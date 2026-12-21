import type { ModelEntry, RateCard } from "@/data/types";
import { MINUTES_PER_MONTH } from "./assumptions";

/** The volume side of one workload line (or one routed slice of it). */
export interface Traffic {
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  /** Share of input tokens that are a repeated prefix. */
  cacheablePrefixShare: number;
}

export interface PricingChoice {
  /** Price the repeated prefix as cache traffic. */
  caching: boolean;
  /** Share of requests billed at the provider's batch / off-peak rates. */
  deferredShare: number;
}

const PER_MILLION = 1_000_000;

/**
 * Probability that a request finds the prefix still in cache.
 *
 * Assumes requests arrive at a steady random (Poisson) rate across the month.
 * A request misses if the previous one came more than `ttlMinutes` ago, because
 * every hit refreshes the entry. Real traffic is burstier than this (busy
 * hours, quiet nights), which makes real hit rates higher, so this errs low.
 */
export function cacheHitRate(requestsPerMonth: number, ttlMinutes: number): number {
  if (requestsPerMonth <= 0 || ttlMinutes <= 0) return 0;
  const perMinute = requestsPerMonth / MINUTES_PER_MONTH;
  return 1 - Math.exp(-perMinute * ttlMinutes);
}

export function prefixTokens(traffic: Traffic): number {
  return traffic.avgInputTokens * traffic.cacheablePrefixShare;
}

/** Caching is possible at all: the provider caches and the prefix is long enough. */
export function cachingPossible(model: ModelEntry, traffic: Traffic): boolean {
  return model.cache !== null && prefixTokens(traffic) >= model.cache.minTokens;
}

/** Apply long-context multipliers when the average prompt crosses the threshold. */
export function effectiveRates(model: ModelEntry, card: RateCard, avgInputTokens: number): RateCard {
  const lc = model.longContext;
  if (!lc || avgInputTokens <= lc.aboveInputTokens) return card;
  const scaleInput = (v: number | undefined) => (v === undefined ? undefined : v * lc.inputMultiplier);
  return {
    inputPerM: card.inputPerM * lc.inputMultiplier,
    outputPerM: card.outputPerM * lc.outputMultiplier,
    cacheReadPerM: scaleInput(card.cacheReadPerM),
    cacheWritePerM: scaleInput(card.cacheWritePerM),
  };
}

/** USD for one request at one rate card. */
function costPerRequest(card: RateCard, traffic: Traffic, cachedPrefix: number, hitRate: number): number {
  const uncached = traffic.avgInputTokens - cachedPrefix;
  let inputCost = uncached * card.inputPerM;
  if (cachedPrefix > 0) {
    const read = card.cacheReadPerM ?? card.inputPerM;
    // A miss pays the write premium where the provider charges one, else the normal input price.
    const miss = card.cacheWritePerM ?? card.inputPerM;
    inputCost += cachedPrefix * (hitRate * read + (1 - hitRate) * miss);
  }
  const outputCost = traffic.avgOutputTokens * card.outputPerM;
  return (inputCost + outputCost) / PER_MILLION;
}

/** Monthly USD for `traffic` on `model` under one pricing choice. */
export function monthlyCost(model: ModelEntry, traffic: Traffic, choice: PricingChoice): number {
  const caching = choice.caching && cachingPossible(model, traffic);
  const cachedPrefix = caching ? prefixTokens(traffic) : 0;
  const hitRate = caching && model.cache ? cacheHitRate(traffic.requestsPerMonth, model.cache.ttlMinutes) : 0;

  const deferredShare = model.deferred ? clamp01(choice.deferredShare) : 0;
  const standard = effectiveRates(model, model.standard, traffic.avgInputTokens);
  const standardCost = costPerRequest(standard, traffic, cachedPrefix, hitRate);
  let deferredCost = 0;
  if (model.deferred && deferredShare > 0) {
    const deferred = effectiveRates(model, model.deferred.rates, traffic.avgInputTokens);
    deferredCost = costPerRequest(deferred, traffic, cachedPrefix, hitRate);
  }
  return traffic.requestsPerMonth * ((1 - deferredShare) * standardCost + deferredShare * deferredCost);
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}
