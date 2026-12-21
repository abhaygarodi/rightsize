import { findModel } from "@/data/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type QualityRequirement, type TaskType } from "@/lib/domain";
import type { Draft, Provenance } from "@/lib/intake/normalise";
import { LIMITS } from "@/lib/limits";
import type { WorkloadLine } from "@/lib/workload";

/**
 * The workload form's state, kept as the strings people type so a half-typed
 * "40k" survives a reload. Pure functions only: the React form is a thin
 * shell over these, and they are unit-tested.
 */

export interface FormLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0-100, as typed. */
  cacheablePct: string;
  /** 0-100, as typed. */
  batchablePct: string;
  alreadyCaching: boolean;
  alreadyBatching: boolean;
}

export type FormField = Exclude<keyof FormLine, "id">;

/** Where a value came from, for values filled in by the plain-English intake. Cleared once the user edits it. */
export interface LineReview {
  provenance: Partial<Record<FormField, Provenance>>;
  notes: string[];
}

export interface FormState {
  lines: FormLine[];
  review: Record<string, LineReview>;
  source: "form" | "intake";
}

export const STORAGE_KEY = "rightsize.workload.v1";

export function newLineId(): string {
  return `line-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyLine(id: string = newLineId()): FormLine {
  return {
    id,
    label: "",
    modelId: "",
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    quality: "good_enough",
    cacheablePct: "0",
    batchablePct: "0",
    alreadyCaching: false,
    alreadyBatching: false,
  };
}

export function initialFormState(): FormState {
  return { lines: [emptyLine("line-1")], review: {}, source: "form" };
}

const SUFFIX: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 };

/** "40k", "1.2M", "40,000", "6 000" -> number. Returns null for anything else. */
export function parseAmount(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/[,\s_]/g, "");
  const m = /^(\d+(?:\.\d+)?)([kmb])?$/.exec(s);
  if (!m) return null;
  return Number(m[1]) * (m[2] ? SUFFIX[m[2]] : 1);
}

function trimNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

/** An intake draft as an editable form line, with the provenance moved to form fields. */
export function draftToForm(draft: Draft): { line: FormLine; review: LineReview } {
  const d = draft.line;
  const line: FormLine = {
    id: d.id,
    label: d.label,
    modelId: d.modelId ?? "",
    requestsPerMonth: d.requestsPerMonth === null ? "" : trimNumber(d.requestsPerMonth),
    avgInputTokens: String(d.avgInputTokens),
    avgOutputTokens: String(d.avgOutputTokens),
    taskType: d.taskType,
    quality: d.quality,
    cacheablePct: trimNumber(d.cacheablePrefixShare * 100),
    batchablePct: trimNumber(d.batchableShare * 100),
    alreadyCaching: false,
    alreadyBatching: false,
  };
  const p = draft.provenance;
  return {
    line,
    review: {
      provenance: {
        modelId: p.modelId,
        requestsPerMonth: p.requestsPerMonth,
        avgInputTokens: p.avgInputTokens,
        avgOutputTokens: p.avgOutputTokens,
        taskType: p.taskType,
        quality: p.quality,
        cacheablePct: p.cacheablePrefixShare,
        batchablePct: p.batchableShare,
      },
      notes: draft.notes,
    },
  };
}

export type LineErrors = Partial<Record<FormField, string>>;
export type LineCheck = { ok: true; line: WorkloadLine } | { ok: false; errors: LineErrors };

function wholeNumber(raw: string, label: string, max: number, errors: LineErrors, field: FormField): number {
  const n = parseAmount(raw);
  if (raw.trim() === "") errors[field] = `Enter ${label}.`;
  else if (n === null) errors[field] = `Use a number, like 40000 or 40k.`;
  else if (Math.round(n) < 1) errors[field] = `Must be at least 1.`;
  else if (n > max) errors[field] = `That's more than ${max.toLocaleString("en-US")}.`;
  return n === null ? 0 : Math.round(n);
}

function percent(raw: string, errors: LineErrors, field: FormField): number {
  const n = Number(raw.trim() === "" ? "0" : raw.trim().replace("%", ""));
  if (!Number.isFinite(n) || n < 0 || n > 100) errors[field] = "Enter a percentage from 0 to 100.";
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 100) / 100 : 0;
}

/** Turns a reviewed form line into an engine line, or says which fields need fixing. */
export function checkLine(f: FormLine): LineCheck {
  const errors: LineErrors = {};
  if (!findModel(f.modelId)) errors.modelId = "Choose the model this workload runs on.";
  const requestsPerMonth = wholeNumber(f.requestsPerMonth, "requests per month", LIMITS.maxRequestsPerMonth, errors, "requestsPerMonth");
  const avgInputTokens = wholeNumber(f.avgInputTokens, "input tokens", LIMITS.maxInputTokens, errors, "avgInputTokens");
  const avgOutputTokens = wholeNumber(f.avgOutputTokens, "output tokens", LIMITS.maxOutputTokens, errors, "avgOutputTokens");
  const cacheablePrefixShare = percent(f.cacheablePct, errors, "cacheablePct");
  const batchableShare = percent(f.batchablePct, errors, "batchablePct");
  if (f.label.length > LIMITS.maxLabelLength) errors.label = `Keep it under ${LIMITS.maxLabelLength} characters.`;
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    line: {
      id: f.id,
      label: f.label.trim(),
      modelId: f.modelId,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType: f.taskType,
      quality: f.quality,
      cacheablePrefixShare,
      batchableShare,
      alreadyCaching: f.alreadyCaching,
      alreadyBatching: f.alreadyBatching,
    },
  };
}

// --- Persistence --------------------------------------------------------------

const str = (v: unknown, max = 80) => (typeof v === "string" ? v.slice(0, max) : "");
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;

/**
 * Reads saved form state defensively: localStorage is user-controlled and may
 * hold an old or hand-edited shape. Anything unusable falls back to a blank form.
 */
export function restoreFormState(raw: string | null): FormState {
  if (!raw) return initialFormState();
  try {
    const data = JSON.parse(raw) as Partial<FormState>;
    if (!Array.isArray(data.lines) || data.lines.length === 0) return initialFormState();
    const lines = data.lines.slice(0, LIMITS.maxLines).map((l: Partial<FormLine>, i): FormLine => ({
      ...emptyLine(str(l.id, 40) || `line-${i + 1}`),
      label: str(l.label, LIMITS.maxLabelLength),
      modelId: str(l.modelId),
      requestsPerMonth: str(l.requestsPerMonth, 20),
      avgInputTokens: str(l.avgInputTokens, 20),
      avgOutputTokens: str(l.avgOutputTokens, 20),
      taskType: oneOf(l.taskType, TASK_TYPES, "chat"),
      quality: oneOf(l.quality, QUALITY_REQUIREMENTS, "good_enough"),
      // An emptied field stays empty while typing; checkLine reads "" as 0%.
      cacheablePct: typeof l.cacheablePct === "string" ? l.cacheablePct.slice(0, 6) : "0",
      batchablePct: typeof l.batchablePct === "string" ? l.batchablePct.slice(0, 6) : "0",
      alreadyCaching: l.alreadyCaching === true,
      alreadyBatching: l.alreadyBatching === true,
    }));
    const review = data.review && typeof data.review === "object" ? data.review : {};
    return { lines, review, source: data.source === "intake" ? "intake" : "form" };
  } catch {
    return initialFormState();
  }
}
