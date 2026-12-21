import { describe, expect, it } from "vitest";
import { checkLine, draftToForm, emptyLine, parseAmount, restoreFormState } from "./form";
import { BRIEF_EXAMPLE_OUTPUT } from "./intake/fixtures";
import { toDraft } from "./intake/normalise";

describe("workload form", () => {
  it("reads amounts the way people type them", () => {
    expect(parseAmount("40k")).toBe(40_000);
    expect(parseAmount("1.2M")).toBe(1_200_000);
    expect(parseAmount("40,000")).toBe(40_000);
    expect(parseAmount("6 000")).toBe(6_000);
    expect(parseAmount("forty")).toBeNull();
    expect(parseAmount("-5")).toBeNull();
  });

  it("turns a complete line into an engine line, with percentages as shares", () => {
    const r = checkLine({
      ...emptyLine("a"),
      modelId: "openai/gpt-6.2-sol",
      requestsPerMonth: "40k",
      avgInputTokens: "1500",
      avgOutputTokens: "300",
      cacheablePct: "70",
      batchablePct: "25",
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.line.requestsPerMonth).toBe(40_000);
      expect(r.line.cacheablePrefixShare).toBe(0.7);
      expect(r.line.batchableShare).toBe(0.25);
    }
  });

  it("names every field that blocks the calculation", () => {
    const r = checkLine({ ...emptyLine("a"), cacheablePct: "140" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["avgInputTokens", "avgOutputTokens", "cacheablePct", "modelId", "requestsPerMonth"]);
  });

  it("keeps the intake's provenance so the review screen can flag inferred values", () => {
    const { line, review } = draftToForm(toDraft(BRIEF_EXAMPLE_OUTPUT.lines[1], 1));
    expect(line.requestsPerMonth).toBe("6000000");
    expect(line.batchablePct).toBe("100");
    expect(review.provenance.requestsPerMonth).toBe("converted");
    expect(review.provenance.modelId).toBe("assumed");
    expect(review.provenance.avgInputTokens).toBe("assumed");
  });

  it("restores saved state defensively and falls back to a blank form", () => {
    expect(restoreFormState("not json").lines).toHaveLength(1);
    expect(restoreFormState(JSON.stringify({ lines: [] })).lines).toHaveLength(1);
    const restored = restoreFormState(JSON.stringify({ lines: [{ id: "x", modelId: "openai/gpt-6-luna", taskType: "bogus", requestsPerMonth: 5 }] }));
    expect(restored.lines[0].modelId).toBe("openai/gpt-6-luna");
    expect(restored.lines[0].taskType).toBe("chat");
    expect(restored.lines[0].requestsPerMonth).toBe("");
  });
});
