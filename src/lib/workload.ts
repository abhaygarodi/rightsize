import { z } from "zod";
import { MODEL_IDS } from "@/data/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "./domain";

/**
 * One schema for every way a workload enters the system: the manual form,
 * the plain-English intake (LLM output is validated against this), the API,
 * and saved reports. Limits are generous for real workloads but stop absurd
 * input from reaching the engine.
 */

export const LIMITS = {
  maxLines: 20,
  maxRequestsPerMonth: 10_000_000_000,
  maxInputTokens: 2_000_000,
  maxOutputTokens: 200_000,
  maxLabelLength: 60,
} as const;

const share = z.number().min(0).max(1);

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().max(LIMITS.maxLabelLength),
  modelId: z.enum(MODEL_IDS, { error: "Unknown model: choose one from the list." }),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.maxRequestsPerMonth),
  avgInputTokens: z.number().int().min(1).max(LIMITS.maxInputTokens),
  avgOutputTokens: z.number().int().min(1).max(LIMITS.maxOutputTokens),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  /** Share of input tokens that are a repeated prefix (system prompt, shared context). */
  cacheablePrefixShare: share,
  /** Share of requests that can wait up to 24 hours. */
  batchableShare: share,
  /** The team already sends cache_control (only matters for opt-in caching providers). */
  alreadyCaching: z.boolean().default(false),
  /** The team already sends its deferrable share through a batch / off-peak path. */
  alreadyBatching: z.boolean().default(false),
});

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(LIMITS.maxLines),
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
export type WorkloadLineInput = z.input<typeof workloadLineSchema>;
export type Workload = z.infer<typeof workloadSchema>;
