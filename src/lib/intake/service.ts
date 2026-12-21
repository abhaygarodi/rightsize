import { findModel, getModel } from "@/data/models";
import { IntakeProviderError, type IntakeModel } from "./gemini";
import { checkRateLimit, reserveSpend, settleSpend, type GuardLimits, type UsageStore } from "./guard";
import { toDraft, type Draft } from "./normalise";
import { PROMPT_VERSION, intakeSystemPrompt, intakeUserMessage } from "./prompt";
import { MAX_INTAKE_CHARS, intakeJsonSchema, parseIntakeOutput } from "./schema";

/**
 * Plain-English intake, end to end. Every failure returns a reason and a
 * message, and the UI falls back to the manual form; nothing here throws to
 * the caller. The LLM is never asked for a cost.
 */

export const MAX_OUTPUT_TOKENS = 2_048;
export const TIMEOUT_MS = 12_000;

export type IntakeFailure =
  | "empty"
  | "too_long"
  | "ai_unavailable"
  | "rate_limited"
  | "daily_cap"
  | "timeout"
  | "provider_error"
  | "invalid_output"
  | "not_workload";

export type IntakeResult =
  | { ok: true; drafts: Draft[]; model: string; promptVersion: string }
  | { ok: false; reason: IntakeFailure; message: string; retryAfterSeconds?: number };

const FALLBACK = "Fill in the form below instead; it takes about a minute.";

export const FAILURE_MESSAGES: Record<IntakeFailure, string> = {
  empty: "Describe your workload first.",
  too_long: `Please keep the description under ${MAX_INTAKE_CHARS.toLocaleString("en-US")} characters.`,
  ai_unavailable: `Automatic reading is switched off right now. ${FALLBACK}`,
  rate_limited: `You've used the automatic reader a lot in a short time. ${FALLBACK}`,
  daily_cap: `The automatic reader has hit today's usage limit. ${FALLBACK}`,
  timeout: `The automatic reader took too long. ${FALLBACK}`,
  provider_error: `The automatic reader isn't responding. ${FALLBACK}`,
  invalid_output: `We couldn't turn that into numbers reliably. ${FALLBACK}`,
  not_workload: "That doesn't look like a description of LLM usage. Try something like: \"a support bot on GPT-6.2 Sol, about 40k chats a month\".",
};

export interface IntakeDeps {
  /** null when no API key is configured: the app still works through the form. */
  model: IntakeModel | null;
  store: UsageStore;
  limits: GuardLimits;
  ip: string;
  now?: () => number;
}

function fail(reason: IntakeFailure, retryAfterSeconds?: number): IntakeResult {
  return { ok: false, reason, message: FAILURE_MESSAGES[reason], ...(retryAfterSeconds && { retryAfterSeconds }) };
}

/** Paid-tier prices of the intake model from our own catalog; unknown models are priced as the flagship. */
function ratesFor(modelName: string) {
  const entry = findModel(`google/${modelName}`) ?? getModel("google/gemini-4-carbon");
  return entry.standard;
}

/**
 * Upper bound on a call's cost: at least 2 characters per token for the
 * prompt, 1 character per token for visitor text (dense scripts), and the
 * full output allowance including thinking.
 */
export function worstCaseCostUsd(modelName: string, system: string, user: string): number {
  const r = ratesFor(modelName);
  const inputTokens = Math.ceil(system.length / 2) + user.length;
  return (inputTokens * r.inputPerM + MAX_OUTPUT_TOKENS * r.outputPerM) / 1_000_000;
}

export async function runIntake(rawText: string, deps: IntakeDeps): Promise<IntakeResult> {
  const now = deps.now ?? Date.now;
  const text = rawText.trim();
  if (!text) return fail("empty");
  if (text.length > MAX_INTAKE_CHARS) return fail("too_long");
  if (!deps.model) return fail("ai_unavailable");

  const rate = await checkRateLimit(deps.store, deps.ip, deps.limits, now());
  if (!rate.allowed) return fail("rate_limited", rate.retryAfterSeconds);

  const system = intakeSystemPrompt();
  const user = intakeUserMessage(text);
  const reservation = await reserveSpend(deps.store, worstCaseCostUsd(deps.model.name, system, user), deps.limits, now());
  if (!reservation) return fail("daily_cap");

  let raw: string;
  let finishReason: string | null;
  try {
    const res = await deps.model.generate({
      system,
      user,
      jsonSchema: intakeJsonSchema(),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      timeoutMs: TIMEOUT_MS,
    });
    const r = ratesFor(deps.model.name);
    const actual = res.usage
      ? (res.usage.inputTokens * r.inputPerM + res.usage.outputTokens * r.outputPerM) / 1_000_000
      : null;
    await settleSpend(deps.store, reservation, actual);
    raw = res.text;
    finishReason = res.finishReason;
  } catch (err) {
    // Keep the reservation: a failed call may still have been billed.
    const kind = err instanceof IntakeProviderError ? err.kind : "provider_error";
    return fail(kind);
  }

  if (finishReason && finishReason !== "STOP") return fail("invalid_output");
  const parsed = parseIntakeOutput(raw);
  if (!parsed.ok) return fail("invalid_output");
  if (parsed.output.notWorkload || parsed.output.lines.length === 0) return fail("not_workload");

  return {
    ok: true,
    drafts: parsed.output.lines.map(toDraft),
    model: deps.model.name,
    promptVersion: PROMPT_VERSION,
  };
}
