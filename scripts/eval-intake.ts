/**
 * Runs the intake against the live model on hand-written cases and prints
 * what it got right and wrong. Needs GEMINI_API_KEY in .env.local.
 *   npm run eval:intake
 */
import { existsSync } from "node:fs";
import { EVAL_CASES, type ExpectedLine } from "@/lib/intake/eval-cases";
import { createGeminiModel, DEFAULT_GEMINI_MODEL } from "@/lib/intake/gemini";
import { MemoryUsageStore } from "@/lib/intake/guard";
import { PROMPT_VERSION } from "@/lib/intake/prompt";
import type { Draft } from "@/lib/intake/normalise";
import { runIntake } from "@/lib/intake/service";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("GEMINI_API_KEY is not set (.env.local)");
  process.exit(1);
}
const model = createGeminiModel(key, process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL);
const store = new MemoryUsageStore();
const limits = { perMinute: 100, perDay: 1_000, dailyBudgetUsd: 1 };

function check(expected: ExpectedLine, d: Draft | undefined): string[] {
  if (!d) return ["line missing"];
  const errors: string[] = [];
  const l = d.line;
  if (expected.taskType && l.taskType !== expected.taskType) errors.push(`taskType ${l.taskType} ≠ ${expected.taskType}`);
  if (expected.modelId !== undefined && l.modelId !== expected.modelId) errors.push(`model ${l.modelId} ≠ ${expected.modelId}`);
  if (expected.requestsPerMonth !== undefined) {
    const want = expected.requestsPerMonth;
    const ok = want === null ? l.requestsPerMonth === null : l.requestsPerMonth !== null && Math.abs(l.requestsPerMonth - want) / want < 0.01;
    if (!ok) errors.push(`requests ${l.requestsPerMonth} ≠ ${want}`);
  }
  if (expected.quality && l.quality !== expected.quality) errors.push(`quality ${l.quality} ≠ ${expected.quality}`);
  if (expected.batchable !== undefined && (l.batchableShare > 0) !== expected.batchable) {
    errors.push(`batchable ${l.batchableShare} ≠ ${expected.batchable}`);
  }
  return errors;
}

async function main() {
  console.log(`${model.name}, prompt ${PROMPT_VERSION}\n`);
  let passed = 0;
  for (const c of EVAL_CASES) {
    const started = Date.now();
    const r = await runIntake(c.text, { model, store, limits, ip: "eval" });
    const ms = Date.now() - started;
    let errors: string[];
    if (c.expect === null) {
      errors = !r.ok && r.reason === "not_workload" ? [] : [`expected not_workload, got ${r.ok ? `${r.drafts.length} lines` : r.reason}`];
    } else if (!r.ok) {
      errors = [`failed: ${r.reason}`];
    } else {
      errors = r.drafts.length !== c.expect.length ? [`${r.drafts.length} lines ≠ ${c.expect.length}`] : [];
      c.expect.forEach((e, i) => errors.push(...check(e, r.drafts[i]).map((x) => `line ${i + 1}: ${x}`)));
    }
    if (errors.length === 0) passed++;
    console.log(`${errors.length === 0 ? "PASS" : "FAIL"}  ${c.name} (${ms} ms)`);
    for (const e of errors) console.log(`      ${e}`);
    if (process.argv.includes("--verbose") && r.ok) {
      for (const d of r.drafts) console.log("      ", JSON.stringify(d.line), JSON.stringify(d.provenance));
    }
  }
  console.log(`\n${passed}/${EVAL_CASES.length} cases passed`);
  if (passed < EVAL_CASES.length) process.exitCode = 1;
}

void main();
