import { workloadLineSchema, type WorkloadLine, type WorkloadLineInput } from "@/lib/workload";

/** A valid line with neutral defaults; override only what a test is about. */
export function makeLine(overrides: Partial<WorkloadLineInput> = {}): WorkloadLine {
  return workloadLineSchema.parse({
    id: "line-1",
    label: "Test line",
    modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 10_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "frontier",
    cacheablePrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  });
}
