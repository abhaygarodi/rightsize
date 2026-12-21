import { describe, expect, it } from "vitest";
import { buildReport, optimiseLine, savingsBand, type LineResult } from "./optimise";
import { makeLine } from "./test-helpers";

const step = (r: LineResult, lever: string) => r.steps.find((s) => s.lever === lever)!;

describe("optimiseLine: lever interaction", () => {
  // Opus 5.5 doing classification where "good enough" is fine, with a long
  // repeated prefix and half the traffic able to wait.
  const line = makeLine({
    modelId: "anthropic/claude-opus-5.5",
    taskType: "classification",
    quality: "good_enough",
    requestsPerMonth: 1_000_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 300,
    cacheablePrefixShare: 0.8,
    batchableShare: 0.5,
  });
  // Same provider only, so the pick has opt-in caching and the caching lever
  // has something to show. The cross-provider pick is tested below.
  const r = optimiseLine(line, { allowProviderSwitch: false });

  it("does not double-count: lever savings add up exactly to current minus optimised", () => {
    const total = r.steps.reduce((acc, s) => acc + s.saving, 0);
    expect(total).toBeCloseTo(r.current.monthlyCost - r.withMeterlineMonthlyCost, 6);
    const diy = r.steps.filter((s) => s.lever !== "commitment").reduce((acc, s) => acc + s.saving, 0);
    expect(diy).toBeCloseTo(r.current.monthlyCost - r.optimisedMonthlyCost, 6);
    for (const s of r.steps) expect(s.saving).toBeGreaterThanOrEqual(0);
  });

  it("prices caching on the recommended model, not on the model being replaced", () => {
    // Current: Opus 5.5 = 1M x (3,000 x $4 + 300 x $20) / 1M = $18,000.
    expect(r.current.monthlyCost).toBeCloseTo(18_000, 4);
    // Cheapest Anthropic model with classification tier 2 or better.
    expect(r.recommended.model.id).toBe("anthropic/claude-haiku-5.5");
    // Haiku 5.5: no cache $450 -> cached prefix $234. Saving $216.
    expect(step(r, "caching").saving).toBeCloseTo(216, 4);
    // Caching Opus itself would have "saved" $9,120. That number must not appear.
    expect(step(r, "caching").saving).toBeLessThan(1_000);
  });

  it("applies batch on top of caching, then the 20% commitment on what is left", () => {
    // Half the traffic at Haiku batch rates: 0.5 x $234 + 0.5 x $117 = $175.50.
    expect(r.optimisedMonthlyCost).toBeCloseTo(175.5, 4);
    expect(step(r, "batch").saving).toBeCloseTo(58.5, 4);
    expect(r.withMeterlineMonthlyCost).toBeCloseTo(175.5 * 0.8, 4);
  });

  it("does not count automatic caching on a cheaper provider as a separate saving", () => {
    const open = optimiseLine(line);
    // Mistral 5 Nano caches automatically, so its cached price is part of the downgrade:
    // 1M x (3,000 x (0.2 x $0.105 + 0.8 x $0.0125) + 300 x $0.30) / 1M = $93 + $90 = $183.
    expect(open.recommended.model.id).toBe("mistral/mistral-5-nano");
    expect(step(open, "downgrade").saving).toBeCloseTo(18_000 - 183, 4);
    expect(step(open, "caching").saving).toBe(0);
    // Half the traffic at batch rates: 0.5 x $183 + 0.5 x $91.50 = $137.25.
    expect(open.optimisedMonthlyCost).toBeCloseTo(137.25, 4);
  });
});

describe("optimiseLine: individual levers", () => {
  it("routes the assumed share of easy requests to the provider's small model", () => {
    // Opus 5.5 chat that must stay frontier, provider switch not allowed.
    // 60% stays on Opus ($1,400 x 0.6 = $840), 40% goes to Haiku 5.5 ($35 x 0.4 = $14).
    const r = optimiseLine(
      makeLine({ modelId: "anthropic/claude-opus-5.5", requestsPerMonth: 100_000, avgInputTokens: 1_000 }),
      { allowProviderSwitch: false },
    );
    expect(r.recommended.model.id).toBe("anthropic/claude-opus-5.5");
    expect(r.router?.model.id).toBe("anthropic/claude-haiku-5.5");
    expect(r.router?.share).toBe(0.4);
    expect(r.optimisedMonthlyCost).toBeCloseTo(854, 4);
  });

  it("does not turn on opt-in caching when low volume makes the write premium a loss", () => {
    const base = {
      modelId: "anthropic/claude-haiku-5.5",
      taskType: "classification" as const,
      quality: "cheapest" as const,
      avgInputTokens: 2_000,
      cacheablePrefixShare: 1,
    };
    const sparse = optimiseLine(makeLine({ ...base, requestsPerMonth: 500 }), { allowProviderSwitch: false });
    expect(step(sparse, "caching").applied).toBe(false);
    const dense = optimiseLine(makeLine({ ...base, requestsPerMonth: 500_000 }), { allowProviderSwitch: false });
    expect(step(dense, "caching").applied).toBe(true);
  });

  it("moves deferrable DeepSeek traffic to off-peak hours", () => {
    // Blended standard: $0.18125 in / $0.725 out -> $326.25. All off-peak: $0.15 / $0.60 -> $270.
    const r = optimiseLine(
      makeLine({
        modelId: "deepseek/deepseek-flash",
        taskType: "summarisation",
        quality: "cheapest",
        requestsPerMonth: 1_000_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        batchableShare: 1,
      }),
      { allowProviderSwitch: false },
    );
    expect(r.current.monthlyCost).toBeCloseTo(326.25, 4);
    expect(step(r, "batch").saving).toBeCloseTo(56.25, 4);
  });

  it("never recommends a pricier model, even when the current one is below the quality bar", () => {
    const r = optimiseLine(makeLine({ modelId: "openai/gpt-6-luna", taskType: "agentic", quality: "frontier" }));
    expect(r.belowRequirement).toBe(true);
    expect(r.optimisedMonthlyCost).toBeLessThanOrEqual(r.current.monthlyCost);
  });
});

describe("report totals and honesty", () => {
  it("reports no savings for an already-efficient setup instead of inventing them", () => {
    const report = buildReport([
      // The cheapest model with classification tier 2 or better.
      makeLine({ modelId: "mistral/mistral-5-nano", taskType: "classification", quality: "good_enough", requestsPerMonth: 1_000 }),
    ]);
    expect(report.totals.monthlySavings).toBeCloseTo(0, 9);
    expect(report.band).toBe("efficient");
  });

  it("adds lines up and annualises the monthly savings", () => {
    const report = buildReport([
      makeLine({ id: "a", modelId: "anthropic/claude-opus-5.5", taskType: "classification", quality: "good_enough" }),
      makeLine({ id: "b", modelId: "openai/gpt-6.3-astra", taskType: "summarisation", quality: "cheapest" }),
    ]);
    const { totals } = report;
    const lineSum = report.lines.reduce((acc, l) => acc + l.current.monthlyCost, 0);
    expect(totals.currentMonthly).toBeCloseTo(lineSum, 9);
    expect(totals.annualSavings).toBeCloseTo(totals.monthlySavings * 12, 9);
    const leverSum = Object.values(totals.byLever).reduce((a, b) => a + b, 0);
    expect(leverSum).toBeCloseTo(totals.currentMonthly - totals.withMeterlineMonthly, 6);
  });

  it("bands savings: under $50 or under 5% is efficient, $1,000+ is high", () => {
    expect(savingsBand(40, 1_000)).toBe("efficient");
    expect(savingsBand(300, 100_000)).toBe("efficient");
    expect(savingsBand(200, 1_000)).toBe("moderate");
    expect(savingsBand(2_000, 10_000)).toBe("high");
  });
});
