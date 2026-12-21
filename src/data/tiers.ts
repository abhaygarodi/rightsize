import { TASK_TYPES, type TaskType, type Tier } from "@/lib/domain";
import type { ModelEntry } from "./types";

/**
 * Quality tier per model and task type, read from public benchmarks on
 * TIERS_CHECKED_ON. MODEL_TIERS.md is generated from this file
 * (`npm run docs`), and a test fails if the two drift apart.
 *
 * Tier 1 is frontier quality for the task, tier 2 is good enough for most
 * production traffic, tier 3 is fine for simple or forgiving traffic, and
 * `null` means "don't recommend this model for this task at any quality level".
 */

export const TIERS_CHECKED_ON = "2026-12-21";

export interface TierSource {
  id: string;
  name: string;
  url: string;
  /** What the board measures, in a few words. */
  measures: string;
  /** Board date as printed on the page, or "undated". */
  asOf: string;
  /** Which task type(s) it decides or cross-checks. */
  usedFor: string;
}

export const TIER_SOURCES: TierSource[] = [
  { id: "S1", name: "Arena Text (overall)", url: "https://arena.ai/leaderboard/chat/text", measures: "human preference in open chat, Arena score", asOf: "2026-12-21", usedFor: "chat" },
  { id: "S2", name: "Arena Text, Instruction Following", url: "https://arena.ai/leaderboard/chat/text/instruction-following", measures: "human preference on instruction-following prompts", asOf: "2026-12-21", usedFor: "classification (proxy)" },
  { id: "S3", name: "Arena WebDev", url: "https://arena.ai/leaderboard/code/webdev", measures: "human preference on web app generation", asOf: "2026-12-21", usedFor: "codegen cross-check" },
  { id: "S4", name: "Arena Coding Index (agents)", url: "https://arena.ai/leaderboard/agent/code", measures: "human preference in coding-agent sessions", asOf: "2026-12-18", usedFor: "codegen cross-check" },
  { id: "S5", name: "Arena Tool Use Index", url: "https://arena.ai/leaderboard/agent/tool-efficiency", measures: "human preference in tool-using sessions", asOf: "2026-12-18", usedFor: "agentic" },
  { id: "S6", name: "Arena Document", url: "https://arena.ai/leaderboard/chat/document", measures: "human preference when answering over documents", asOf: "2026-12-21", usedFor: "cross-check only" },
  { id: "S7", name: "Artificial Analysis Intelligence Index v5.1", url: "https://artificialanalysis.ai/leaderboards/models", measures: "composite of 9 evaluations", asOf: "undated", usedFor: "sanity check on overall capability" },
  { id: "S8", name: "Artificial Analysis Terminal-Bench 4.1", url: "https://artificialanalysis.ai/evaluations/terminalbench-4-1", measures: "multi-step terminal tasks, % solved", asOf: "undated", usedFor: "agentic" },
  { id: "S9", name: "Artificial Analysis AutomationBench-AA v1.5", url: "https://artificialanalysis.ai/evaluations/automationbench-aa", measures: "SaaS workflow automation, % solved (current models only)", asOf: "undated", usedFor: "agentic" },
  { id: "S10", name: "Artificial Analysis τ³-Banking", url: "https://artificialanalysis.ai/evaluations/tau3-banking", measures: "tool-using customer-service agent, % solved (older models only)", asOf: "undated", usedFor: "agentic, previous-generation models" },
  { id: "S11", name: "Artificial Analysis Terminal-Bench Hard", url: "https://artificialanalysis.ai/evaluations/terminalbench-hard", measures: "terminal tasks, % solved (older models only)", asOf: "undated", usedFor: "cross-check" },
  { id: "S12", name: "Artificial Analysis FrontierCode-AA 2.0", url: "https://artificialanalysis.ai/evaluations/frontiercode-2-0", measures: "would the change be merged into a real repo, %", asOf: "undated", usedFor: "codegen" },
  { id: "S13", name: "Artificial Analysis IFBench", url: "https://artificialanalysis.ai/evaluations/ifbench", measures: "following output constraints, % (older models only)", asOf: "undated", usedFor: "classification cross-check" },
  { id: "S14", name: "Artificial Analysis AA-LCR v1.1", url: "https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning", measures: "reasoning over 10k-100k token documents, %", asOf: "undated", usedFor: "summarisation (proxy), rag" },
  { id: "S15", name: "Artificial Analysis GDPval-AA v2.1", url: "https://artificialanalysis.ai/evaluations/gdpval-aa", measures: "knowledge-work deliverables, Elo", asOf: "undated", usedFor: "summarisation cross-check" },
  { id: "S16", name: "Artificial Analysis AA-Omniscience v1.1", url: "https://artificialanalysis.ai/evaluations/omniscience", measures: "knowledge vs hallucination, net score -100 to 100", asOf: "undated", usedFor: "cross-check only" },
  { id: "S17", name: "FACTS Grounding (Kaggle)", url: "https://www.kaggle.com/benchmarks/google/facts-grounding", measures: "answers grounded in the supplied context, %", asOf: "2026-12-13", usedFor: "rag" },
  { id: "S18", name: "ExtractBench (LlamaIndex, Kaggle)", url: "https://www.kaggle.com/benchmarks/llamaindex-org/extractbench", measures: "schema-guided extraction from enterprise documents, %", asOf: "2026-12-19", usedFor: "classification" },
  { id: "S19", name: "SWE-bench Verified", url: "https://www.swebench.com/", measures: "resolving real GitHub issues, % (newest rows Feb 2026)", asOf: "2026-02", usedFor: "cross-check only (stale)" },
  { id: "S20", name: "Berkeley Function Calling Leaderboard V4", url: "https://gorilla.cs.berkeley.edu/leaderboard.html", measures: "function calling accuracy, %", asOf: "2026-04-12", usedFor: "cross-check only (stale)" },
  { id: "S21", name: "Qwen3.5-9B model card", url: "https://huggingface.co/Qwen/Qwen3.5-9B", measures: "provider-reported benchmark scores", asOf: "undated", usedFor: "cross-check only (provider claim)" },
  { id: "S22", name: "Groq gpt-oss-120b model page", url: "https://console.groq.com/docs/model/openai/gpt-oss-120b", measures: "provider-reported benchmark scores", asOf: "undated", usedFor: "cross-check only (provider claim)" },
];

/** Which board decides each task type. MODEL_TIERS.md prints this. */
export const TASK_BOARDS: Record<TaskType, string> = {
  chat: "S1",
  classification: "the worse of S18 and S2",
  summarisation: "S14 (no summarisation-specific board exists; long-document reasoning is the closest)",
  codegen: "S12, with S3, S4, S8 and S11 where S12 has no entry",
  rag: "the worse of S14 and S17",
  agentic: "the median of S8, S9 and S5, rounded toward the worse tier (S10 for older models)",
};

export interface TierRow {
  tiers: Record<TaskType, Tier | null>;
  /** Cells with no score on the deciding board: a judgment from the cross-checks. */
  judgment: TaskType[];
  /** The scores behind the row, with source ids. */
  evidence: string;
}

/**
 * `spec` lists tiers in TASK_TYPES order (chat, classification, summarisation,
 * codegen, rag, agentic), separated by "/". "N" means not recommended; a
 * trailing "J" marks a judgment cell.
 */
function row(spec: string, evidence: string): TierRow {
  const cells = spec.split("/");
  if (cells.length !== TASK_TYPES.length) throw new Error(`Bad tier spec: ${spec}`);
  const tiers = {} as Record<TaskType, Tier | null>;
  const judgment: TaskType[] = [];
  TASK_TYPES.forEach((task, i) => {
    const cell = cells[i];
    const value = cell.replace("J", "");
    tiers[task] = value === "N" ? null : (Number(value) as Tier);
    if (cell.endsWith("J")) judgment.push(task);
  });
  return { tiers, judgment, evidence };
}

export const TIER_TABLE: Record<string, TierRow> = {
  "openai/gpt-6.3-astra": row("1/1/1J/1/2/1", "S1 1,552 (#1 overall); S2 1,532; S18 90.8; S12 48.4; S3 1,940 (#1); S17 61.9; S8 66.2; S9 82.4; S5 1,218. Not on S14."),
  "openai/gpt-6.2-sol": row("2/2/1J/1/1/2", "S1 1,466; S2 1,459; S12 44.4; S17 78.0; S8 60.1; S9 68.9; S5 1,190; S15 1,549. Not on S14. Codegen 1 rests on S12; the Arena coding boards (S3 1,756, S4 1,267) put it mid-pack."),
  "openai/gpt-6.1-terra": row("2/2/1/1/1/2", "S1 1,475; S2 1,467; S14 82.7; S17 84.2 (#1); S12 42.1; S8 56.6; S9 64.0; S5 1,218."),
  "openai/gpt-6-luna": row("2/2/1/3/1/3", "S1 1,441; S2 1,434; S14 83.3; S17 76.7; S12 25.2; S8 12.6; S9 45.9; S5 1,072. S16 -8: watch for hallucination on open questions."),
  "openai/gpt-5.6-sol": row("2/1/1/3J/2/2J", "S1 1,485; S2 1,490; S18 91.0; S14 84.0; S17 61.9; S8 39.9; S10 44.3; S5 1,188; S3 1,615; S4 1,167. Not on S12."),
  "openai/gpt-5.4-mini": row("2/2/2/3J/2/3J", "S1 1,447; S2 1,435; S18 86.4; S14 77.0; S8 2.0; S11 52.3; S10 25.6; S3 1,398. Not on S12."),
  "openai/gpt-5.4-nano": row("3/3/2/NJ/2/3J", "S1 1,401; S2 1,386; S18 68.9; S13 75.9; S14 76.7; S8 0.5; S11 42.4; S10 27.4. Not on S12."),
  "anthropic/claude-fable-5.2": row("1/1/1/1/1/1", "S1 1,506; S2 1,502; S14 83.3; S15 1,833; S12 49.1 (best); S4 1,492 (#1); S8 61.6; S9 81.3; S5 1,284 (#1); S16 67 (#1). Not on S17 or S18."),
  "anthropic/claude-opus-5.5": row("1/1/1/1/2/1", "S1 1,503; S2 1,512; S18 89.9; S14 84.7; S15 1,866 (#1); S12 46.9; S17 62.4 (sets rag to 2); S8 59.6; S9 64.7; S5 1,271."),
  "anthropic/claude-sonnet-5.5": row("2/1/1/1/2/1", "S1 1,473; S2 1,478; S14 82.7; S15 1,838; S12 41.9; S17 62.5; S8 65.2; S9 69.3; S5 1,269 (#3)."),
  "anthropic/claude-haiku-5.5": row("3/2/1/2/2/3", "S1 1,423; S2 1,424; S18 88.0; S14 82.7; S15 1,629; S12 34.9; S17 57.0; S8 33.3; S9 45.9; S5 1,206."),
  "anthropic/claude-opus-4.8": row("2/1/2/3J/2/3J", "S1 1,482; S2 1,492; S14 77.7; S15 1,466; S3 1,556; S8 21.7; S11 58.3; S10 34.2. Not on S12 or S18."),
  "anthropic/claude-sonnet-4.6": row("2/2/2/3J/2/3J", "S1 1,472; S2 1,474; S14 80.0; S3 1,522; S8 2.5; S11 53.0; S10 34.4. Not on S12 or S18."),
  "anthropic/claude-haiku-4.5": row("3/3/2/N/2/3J", "S1 1,414; S2 1,415; S18 81.6; S14 74.3; S12 0.4; S8 0.0; S10 9.3. Codegen is my call: S12 says no, while the stale S19 (66.6%, Feb 2026) suggests routine fixes work."),
  "google/gemini-4-carbon": row("1/1/1J/2/1/1", "S1 1,528; S2 1,537 (#1); S15 1,733; S12 40.6; S17 77.2; S8 66.2; S9 77.5. Not on S14."),
  "google/gemini-4-neon": row("1/1/1J/1/1/1", "S1 1,514; S2 1,517; S12 44.4; S17 81.6; S8 65.2; S9 89.3 (#1). Not on S14."),
  "google/gemini-helium": row("1/1/1J/2/2J/1", "S1 1,497; S2 1,482; S18 90.3; S12 40.2; S8 61.6; S9 85.2; S5 1,136. Not on S14 or S17."),
  "google/gemini-3.8-flash": row("1/1/2/3/2/3", "S1 1,497; S2 1,494; S14 81.3; S17 68.2; S12 18.7; S8 18.2; S5 1,054; S10 44.9."),
  "google/gemini-3.5-flash-lite": row("2/2/2/N/2/3", "S1 1,455; S2 1,444; S18 79.4; S14 76.0; S17 65.9; S12 6.0; S8 1.0; S9 34.1; S10 17.5."),
  "google/gemini-3.1-pro-preview": row("2/1/1/3J/2/3", "S1 1,487; S2 1,480; S14 82.0; S17 56.6; S3 1,447; S8 4.0; S11 53.8; S10 21.4; S5 969. Not on S12. S15 801 conflicts with S14."),
  "google/gemini-2.5-flash-lite": row("3J/3/3/NJ/3/NJ", "S1 and S2 list only preview builds (1,379 and 1,369); S13 49.9; S14 55.7; S11 4.5. Not on S8 or S12."),
  "mistral/mistral-large-4": row("3/2/2J/3/2J/3", "S1 1,424; S2 1,427; S14 81.3 (preview build only); S12 15.0; S8 24.7; S9 58.8; S5 1,049; S7 24."),
  "mistral/mistral-5-flash": row("2/2/2J/3/3J/2", "S1 1,443; S2 1,444; S12 24.9; S8 44.4; S9 79.3; S5 1,139; S7 37. Not on S14 or S17."),
  "mistral/mistral-5-nano": row("3/2/3J/3/3J/3", "S1 1,425; S2 1,417; S12 28.2; S8 32.8; S9 75.2; S5 1,137; S7 33. Not on S14 or S17."),
  "mistral/mistral-small-4": row("3J/3J/3/N/3/N", "Not on S1 or S2. S13 48.2; S14 49.7; S12 0.0; S8 0.0; S9 0.6; S10 4.9; S16 -31."),
  "deepseek/deepseek-v4-pro": row("2/2/2/3/2/3", "S1 1,464; S2 1,461; S14 80.3; S15 1,459; S12 17.1; S8 14.1; S9 52.7; S10 39.6."),
  "deepseek/deepseek-flash": row("3J/1/2J/3/3J/2", "Scores for V4.1 Flash. Not on S1 or S2; S18 86.9; S12 28.4; S3 1,704; S8 53.0; S9 75.8; S5 1,134; S7 38. Not on S14 or S17."),
  "groq/gpt-oss-120b": row("3/3/3/N/N/N", "S1 1,352; S2 1,323; S14 52.0; S17 20.1 (last of 32); S12 0.0; S8 0.0; S9 0.0; S10 12.8; S16 -46. S22 (Groq's own page) claims 62.4% on SWE-bench Verified; not independent."),
  "groq/gpt-oss-20b": row("3/3/3/N/3/N", "S1 1,318; S2 1,281; S13 65.1; S14 34.7; S8 0.0; S10 7.0."),
  "together/kimi-k3.1-pro": row("2/1/1/3/1/2", "S1 1,485; S2 1,485; S14 86.3 (best); S15 1,860; S12 25.5; S8 68.2 (best); S9 73.2; S5 1,131; S7 43 (top open-weight model). Not on S17."),
  "together/deepseek-v4.1-flash": row("3J/1/2J/3/3J/2", "Same model and evidence as DeepSeek Flash on DeepSeek's own API: S18 86.9; S12 28.4; S8 53.0; S9 75.8; S5 1,134."),
  "together/qwen3.5-9b": row("3J/3J/3/NJ/3/N", "Not on S1, S2 or S18. S13 66.7; S14 70.0; S11 24.2; S8 0.5; S10 7.0. S21 (provider card) claims TAU2-Bench 79.1, which S8 and S10 contradict."),
};

/** Caveats that apply to the whole table. MODEL_TIERS.md prints these. */
export const TIER_CAVEATS: string[] = [
  "Scores are for the highest reasoning-effort setting each board lists. At low effort the tiers do not hold: on S8, GPT-6.3 Astra (low) scores 48.5% and Claude Opus 5.5 (low) 31.3%; on S12, Claude Sonnet 5.5 (low) scores 7.1%.",
  "Groq and Together run open-weight models; the scores are for the model, not for that host's serving setup.",
  "Version mapping is an assumption: DeepSeek V4 Pro is read as the 0813 build, DeepSeek Flash as V4.1 Flash (1214 build), Mistral Large 4 as the GA release although S14 lists only its preview.",
  "No public benchmark measures classification accuracy directly. S18 (extraction) and S2 (instruction-following preference) are the closest; S13 is used where a model has neither.",
  "S19 (SWE-bench Verified, newest rows Feb 2026) and S20 (BFCL, updated 2026-04-12) predate most of these models, so they only cross-check.",
  "Google runs S17 (FACTS Grounding) and is also a provider in this catalog.",
];

/** Tier for this model on this task; `null` if it should not be recommended. */
export function tierFor(model: ModelEntry, task: TaskType): Tier | null {
  return TIER_TABLE[model.id]?.tiers[task] ?? null;
}
