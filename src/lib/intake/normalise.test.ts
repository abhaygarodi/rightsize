import { describe, expect, it } from "vitest";
import { BRIEF_EXAMPLE_OUTPUT } from "./fixtures";
import { toDraft } from "./normalise";
import type { IntakeLine } from "./schema";

describe("normalising the LLM's reading into workload fields", () => {
  const [bot, tagging] = BRIEF_EXAMPLE_OUTPUT.lines.map(toDraft);

  it("converts periods in code and marks the converted values", () => {
    expect(bot.line.requestsPerMonth).toBe(40_000);
    expect(bot.provenance.requestsPerMonth).toBe("stated");
    // 200k per night x 30 nights
    expect(tagging.line.requestsPerMonth).toBe(6_000_000);
    expect(tagging.provenance.requestsPerMonth).toBe("converted");
    expect(tagging.notes.join(" ")).toContain("6,000,000 per month");
  });

  it("marks a generic model name as a mapping, not as stated", () => {
    expect(bot.line.modelId).toBe("openai/gpt-6.3-astra");
    expect(bot.provenance.modelId).toBe("converted");
  });

  it("marks a model carried over from another workload as an assumption", () => {
    expect(tagging.line.modelId).toBe("openai/gpt-6.3-astra");
    expect(tagging.provenance.modelId).toBe("assumed");
    expect(tagging.notes.join(" ")).toContain("No model named");
  });

  it("turns hints into lever inputs and fills sizes from task defaults, marked as assumed", () => {
    expect(bot.line.cacheablePrefixShare).toBe(0.7); // "long system prompt"
    expect(bot.line.avgInputTokens).toBeGreaterThanOrEqual(4_000);
    expect(bot.provenance.avgInputTokens).toBe("assumed");
    expect(tagging.line.batchableShare).toBe(1); // nightly job
    expect(bot.line.batchableShare).toBe(0); // live chat
    expect(bot.line.quality).toBe("good_enough");
    expect(bot.provenance.quality).toBe("assumed");
  });

  it("converts words and pages to tokens", () => {
    const line: IntakeLine = {
      ...BRIEF_EXAMPLE_OUTPUT.lines[0],
      inputSize: { value: 3, unit: "pages" },
      outputSize: { value: 150, unit: "words" },
    };
    const d = toDraft(line, 0);
    expect(d.line.avgInputTokens).toBe(2_000); // 3 x 500 words x 4/3
    expect(d.line.avgOutputTokens).toBe(200);
    expect(d.provenance.avgInputTokens).toBe("converted");
  });

  it("leaves model and volume empty when the text doesn't give them, for the user to fill", () => {
    const d = toDraft({ ...BRIEF_EXAMPLE_OUTPUT.lines[0], modelId: null, modelMentioned: null, volume: null }, 0);
    expect(d.line.modelId).toBeNull();
    expect(d.line.requestsPerMonth).toBeNull();
    expect(d.provenance.modelId).toBe("missing");
    expect(d.provenance.requestsPerMonth).toBe("missing");
  });

  it("turns a model id we have no price for into a missing field, not a failed intake", () => {
    const d = toDraft({ ...BRIEF_EXAMPLE_OUTPUT.lines[0], modelMentioned: "gpt-4o", modelId: "openai/gpt-4o" }, 0);
    expect(d.line.modelId).toBeNull();
    expect(d.provenance.modelId).toBe("missing");
    expect(d.notes.join(" ")).toContain("gpt-4o");
  });

  it("treats an exact model name as stated", () => {
    const d = toDraft({ ...BRIEF_EXAMPLE_OUTPUT.lines[0], modelMentioned: "Claude Sonnet 5.5", modelId: "anthropic/claude-sonnet-5.5" }, 0);
    expect(d.provenance.modelId).toBe("stated");
  });
});
