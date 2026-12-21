import { describe, expect, it } from "vitest";
import { workloadLineSchema, workloadSchema } from "./workload";

const valid = {
  id: "l1",
  label: "Support bot",
  modelId: "openai/gpt-6.2-sol",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 400,
  taskType: "chat",
  quality: "good_enough",
  cacheablePrefixShare: 0.7,
  batchableShare: 0,
};

describe("workload schema", () => {
  it("accepts a complete line and fills defaults", () => {
    const parsed = workloadLineSchema.parse(valid);
    expect(parsed.alreadyCaching).toBe(false);
    expect(parsed.alreadyBatching).toBe(false);
  });

  it("rejects unknown models, shares outside 0-1 and fractional request counts", () => {
    expect(workloadLineSchema.safeParse({ ...valid, modelId: "openai/gpt-4o" }).success).toBe(false);
    expect(workloadLineSchema.safeParse({ ...valid, cacheablePrefixShare: 1.2 }).success).toBe(false);
    expect(workloadLineSchema.safeParse({ ...valid, requestsPerMonth: 10.5 }).success).toBe(false);
  });

  it("caps the number of lines", () => {
    const lines = Array.from({ length: 21 }, (_, i) => ({ ...valid, id: `l${i}` }));
    expect(workloadSchema.safeParse({ lines }).success).toBe(false);
    expect(workloadSchema.safeParse({ lines: [] }).success).toBe(false);
  });
});
