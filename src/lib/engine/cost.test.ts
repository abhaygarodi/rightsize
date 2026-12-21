import { describe, expect, it } from "vitest";
import { getModel } from "@/data/models";
import { cacheHitRate, monthlyCost } from "./cost";
import { MINUTES_PER_MONTH } from "./assumptions";

const noLevers = { caching: false, deferredShare: 0 };

describe("monthlyCost", () => {
  it("prices a plain workload from the published per-token rates", () => {
    // Sonnet 5.5: $2 in / $10 out. 10k requests x (2,000 x $2 + 500 x $10) / 1M = $90.
    const cost = monthlyCost(
      getModel("anthropic/claude-sonnet-5.5"),
      { requestsPerMonth: 10_000, avgInputTokens: 2_000, avgOutputTokens: 500, cacheablePrefixShare: 0 },
      noLevers,
    );
    expect(cost).toBeCloseTo(90, 6);
  });

  it("prices cache hits at the cached rate when traffic keeps the cache warm", () => {
    // GPT-6.2 Sol at 100 requests/minute: hit rate is effectively 1.
    // Per request: 2,000 uncached x $2 + 2,000 cached x $0.10 + 500 out x $10 = 9,200 micro-dollars.
    const requests = 100 * MINUTES_PER_MONTH;
    const cost = monthlyCost(
      getModel("openai/gpt-6.2-sol"),
      { requestsPerMonth: requests, avgInputTokens: 4_000, avgOutputTokens: 500, cacheablePrefixShare: 0.5 },
      { caching: true, deferredShare: 0 },
    );
    expect(cost).toBeCloseTo(requests * 0.0092, 4);
  });

  it("charges the write premium on misses for opt-in caching providers", () => {
    // One request an hour on average: the previous request is within the 5-minute
    // TTL only 1 - e^(-5/60) = 8% of the time. Every other prefix is a $2.50 write
    // instead of a $2 plain read, so caching makes this workload more expensive.
    const sonnet = getModel("anthropic/claude-sonnet-5.5");
    const traffic = { requestsPerMonth: 730, avgInputTokens: 2_000, avgOutputTokens: 1, cacheablePrefixShare: 1 };
    const cached = monthlyCost(sonnet, traffic, { caching: true, deferredShare: 0 });
    const plain = monthlyCost(sonnet, traffic, noLevers);
    const hit = 1 - Math.exp(-5 / 60);
    const perRequest = (tokens: number, inputRate: number) => (tokens * inputRate + 1 * 10) / 1e6;
    expect(plain).toBeCloseTo(730 * perRequest(2_000, 2), 9);
    expect(cached).toBeCloseTo(730 * perRequest(2_000, hit * 0.1 + (1 - hit) * 2.5), 9);
    expect(cached).toBeGreaterThan(plain);
  });

  it("ignores caching when the prefix is shorter than the provider minimum", () => {
    // OpenAI caches only prefixes of 1,024+ tokens; 500 tokens is below that.
    const luna = getModel("openai/gpt-6-luna");
    const traffic = { requestsPerMonth: 1_000_000, avgInputTokens: 1_000, avgOutputTokens: 100, cacheablePrefixShare: 0.5 };
    expect(monthlyCost(luna, traffic, { caching: true, deferredShare: 0 })).toBeCloseTo(
      monthlyCost(luna, traffic, noLevers),
      9,
    );
  });

  it("applies long-context rates above the threshold (Haiku 5.5 over 100K tokens costs 5x)", () => {
    // 150,000 x $0.50 + 1,000 x $2.50 = 77,500 micro-dollars per request.
    const cost = monthlyCost(
      getModel("anthropic/claude-haiku-5.5"),
      { requestsPerMonth: 1, avgInputTokens: 150_000, avgOutputTokens: 1_000, cacheablePrefixShare: 0 },
      noLevers,
    );
    expect(cost).toBeCloseTo(0.0775, 9);
  });

  it("bills only the deferred share at batch rates", () => {
    // Opus 5.5: standard 1,000 x $4 + 100 x $20 = $0.006; batch is half. 25% deferred -> 0.875 x.
    const opus = getModel("anthropic/claude-opus-5.5");
    const traffic = { requestsPerMonth: 1_000, avgInputTokens: 1_000, avgOutputTokens: 100, cacheablePrefixShare: 0 };
    expect(monthlyCost(opus, traffic, { caching: false, deferredShare: 0.25 })).toBeCloseTo(6 * 0.875, 9);
  });
});

describe("cacheHitRate", () => {
  it("is near zero for sparse traffic and near one for dense traffic", () => {
    expect(cacheHitRate(730, 5)).toBeLessThan(0.1); // one request an hour
    expect(cacheHitRate(MINUTES_PER_MONTH * 10, 5)).toBeGreaterThan(0.999); // ten a minute
    expect(cacheHitRate(0, 5)).toBe(0);
  });
});
