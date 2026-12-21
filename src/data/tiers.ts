import type { TaskType, Tier } from "@/lib/domain";
import type { CapabilityClass, ModelEntry } from "./types";

/**
 * Quality tier per task type.
 *
 * Step 1: each model gets a capability class (models.ts).
 * Step 2: the class maps to a tier per task type with the matrix below. Easy,
 *         well-specified tasks (classification, summarisation) saturate early,
 *         so a "strong" model is already frontier-grade there; long multi-step
 *         work (code generation, agents) separates models the most.
 * Step 3: per-model overrides, each backed by a source in MODEL_TIERS.md.
 *
 * `null` means "don't recommend this model for this task at any quality level".
 */
const CLASS_MATRIX: Record<CapabilityClass, Record<TaskType, Tier | null>> = {
  frontier: { chat: 1, classification: 1, summarisation: 1, codegen: 1, rag: 1, agentic: 1 },
  strong: { chat: 2, classification: 1, summarisation: 1, codegen: 2, rag: 2, agentic: 2 },
  efficient: { chat: 3, classification: 2, summarisation: 2, codegen: 3, rag: 3, agentic: 3 },
  tiny: { chat: 3, classification: 3, summarisation: 3, codegen: null, rag: 3, agentic: null },
};

/** Per-model exceptions to the class matrix. Keep each one sourced in MODEL_TIERS.md. */
const OVERRIDES: Partial<Record<string, Partial<Record<TaskType, Tier | null>>>> = {};

export function tierFor(model: ModelEntry, task: TaskType): Tier | null {
  const override = OVERRIDES[model.id]?.[task];
  if (override !== undefined) return override;
  return CLASS_MATRIX[model.capability][task];
}

export { CLASS_MATRIX };
