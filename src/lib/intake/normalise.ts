import { findModel } from "@/data/models";
import type { QualityRequirement, TaskType } from "@/lib/domain";
import type { WorkloadLine } from "@/lib/workload";
import type { IntakeLine } from "./schema";

/**
 * Turns the LLM's reading of the text into workload fields, with every
 * conversion and every default done here in code, and records where each
 * value came from so the review screen can mark it.
 */

export type Provenance = "stated" | "converted" | "assumed" | "missing";

export type DraftField =
  | "modelId"
  | "requestsPerMonth"
  | "avgInputTokens"
  | "avgOutputTokens"
  | "taskType"
  | "quality"
  | "cacheablePrefixShare"
  | "batchableShare";

/** A workload line the user still has to confirm. Model and volume can be missing. */
export interface DraftLine extends Omit<WorkloadLine, "modelId" | "requestsPerMonth"> {
  modelId: string | null;
  requestsPerMonth: number | null;
}

export interface Draft {
  line: DraftLine;
  provenance: Record<DraftField, Provenance>;
  /** Plain-English notes for the review screen, e.g. "200,000 per day x 30 days". */
  notes: string[];
}

/** Typical shapes per task type, used only when the text gives no size. */
export const TASK_DEFAULTS: Record<TaskType, { input: number; output: number; prefixShare: number }> = {
  chat: { input: 1_500, output: 300, prefixShare: 0.5 },
  classification: { input: 800, output: 20, prefixShare: 0.6 },
  summarisation: { input: 4_000, output: 400, prefixShare: 0.1 },
  codegen: { input: 6_000, output: 800, prefixShare: 0.4 },
  rag: { input: 5_000, output: 400, prefixShare: 0.2 },
  agentic: { input: 20_000, output: 1_500, prefixShare: 0.6 },
};

/** Requests per period → per month. A month is 30 days for daily jobs. */
const PER_MONTH: Record<"day" | "week" | "month" | "year", number> = {
  day: 30,
  week: 52 / 12,
  month: 1,
  year: 1 / 12,
};

/**
 * Units → tokens. OpenAI's rule of thumb: 1 token ≈ 4 characters ≈ 0.75 words.
 * A page is taken as 500 words.
 */
const TOKENS_PER: Record<"tokens" | "words" | "characters" | "pages", number> = {
  tokens: 1,
  words: 4 / 3,
  characters: 1 / 4,
  pages: 500 * (4 / 3),
};

const PREFIX_SHARE = { none: 0, short: 0.3, long: 0.7 } as const;
const LONG_PREFIX_MIN_INPUT = 4_000;
const WAIT_SHARE = { none: 0, some: 0.5, all: 1 } as const;
const DEFAULT_QUALITY: QualityRequirement = "good_enough";

const normaliseName = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "");

/** The mention names the catalog model itself, not an older or generic stand-in. */
function mentionMatches(mention: string, modelName: string): boolean {
  const name = normaliseName(modelName.replace(/ on (Groq|Together)$/, ""));
  return normaliseName(mention).includes(name);
}

export function toDraft(src: IntakeLine, index: number): Draft {
  const notes: string[] = [];
  const defaults = TASK_DEFAULTS[src.taskType];

  // Model
  const model = src.modelId ? findModel(src.modelId) : undefined;
  let modelProv: Provenance = "missing";
  if (src.modelId && !model) {
    notes.push(`"${src.modelMentioned ?? src.modelId}" isn't a model we have prices for; please pick one.`);
  }
  if (model && !src.modelMentioned) {
    // Carried over from elsewhere in the text (prompt rule 13): a guess, so flag it.
    modelProv = "assumed";
    notes.push(`No model named for this workload; assumed ${model.name}. Please check.`);
  } else if (model && src.modelMentioned) {
    modelProv = mentionMatches(src.modelMentioned, model.name) ? "stated" : "converted";
    if (modelProv === "converted") {
      notes.push(`"${src.modelMentioned}" mapped to ${model.name}, the closest current model.`);
    }
  }

  // Volume
  let requestsPerMonth: number | null = null;
  let volumeProv: Provenance = "missing";
  if (src.volume) {
    requestsPerMonth = Math.max(1, Math.round(src.volume.count * PER_MONTH[src.volume.period]));
    volumeProv = src.volume.period === "month" ? "stated" : "converted";
    if (volumeProv === "converted") {
      notes.push(`${src.volume.count.toLocaleString("en-US")} per ${src.volume.period} → ${requestsPerMonth.toLocaleString("en-US")} per month.`);
    }
  }

  // Sizes
  const tokens = (s: IntakeLine["inputSize"]) => (s ? Math.max(1, Math.round(s.value * TOKENS_PER[s.unit])) : null);
  let avgInputTokens = tokens(src.inputSize);
  let inputProv: Provenance = src.inputSize ? (src.inputSize.unit === "tokens" ? "stated" : "converted") : "assumed";
  if (avgInputTokens === null) {
    avgInputTokens = src.repeatedPrefix === "long" ? Math.max(defaults.input, LONG_PREFIX_MIN_INPUT) : defaults.input;
    inputProv = "assumed";
  }
  let avgOutputTokens = tokens(src.outputSize);
  const outputProv: Provenance = src.outputSize ? (src.outputSize.unit === "tokens" ? "stated" : "converted") : "assumed";
  if (avgOutputTokens === null) avgOutputTokens = defaults.output;

  // Levers
  const cacheablePrefixShare = src.repeatedPrefix ? PREFIX_SHARE[src.repeatedPrefix] : defaults.prefixShare;
  const prefixProv: Provenance = src.repeatedPrefix ? "converted" : "assumed";
  const batchableShare = src.canWait ? WAIT_SHARE[src.canWait] : 0;
  const batchProv: Provenance = src.canWait ? "converted" : "assumed";
  const quality = src.quality ?? DEFAULT_QUALITY;

  return {
    line: {
      id: `line-${index + 1}`,
      label: src.label.trim().slice(0, 60) || `Workload ${index + 1}`,
      modelId: model?.id ?? null,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType: src.taskType,
      quality,
      cacheablePrefixShare,
      batchableShare,
      alreadyCaching: false,
      alreadyBatching: false,
    },
    provenance: {
      modelId: modelProv,
      requestsPerMonth: volumeProv,
      avgInputTokens: inputProv,
      avgOutputTokens: outputProv,
      taskType: "converted",
      quality: src.quality ? "converted" : "assumed",
      cacheablePrefixShare: prefixProv,
      batchableShare: batchProv,
    },
    notes,
  };
}
