import type { ProviderId } from "@/lib/domain";

/** Prices in USD per 1M tokens. */
export interface RateCard {
  inputPerM: number;
  outputPerM: number;
  /** Price of an input token served from the prompt cache. */
  cacheReadPerM?: number;
  /** Price of writing a prefix into the cache (only providers that charge a write premium). */
  cacheWritePerM?: number;
}

export interface DeferredPricing {
  /** What the provider calls it: a batch API or an off-peak price window. */
  label: "Batch API" | "Off-peak pricing";
  rates: RateCard;
  /** Worst-case wait before a deferred request is answered. */
  maxDelayHours: number;
  sourceUrl: string;
}

export interface CachePolicy {
  /**
   * true  = the team must change code to get cache hits (e.g. Anthropic `cache_control`).
   * false = the provider caches repeated prefixes automatically, so a team already gets it today.
   */
  optIn: boolean;
  /** How long an unused cache entry survives. Drives the hit-rate estimate. */
  ttlMinutes: number;
  /** Prefixes shorter than this are never cached. */
  minTokens: number;
  sourceUrl: string;
  /** Which of the values above are our assumptions rather than documented. */
  note?: string;
}

export interface LongContextPricing {
  /** Requests whose prompt exceeds this many input tokens pay the multiplied rates. */
  aboveInputTokens: number;
  inputMultiplier: number;
  outputMultiplier: number;
}

/** Where a model sits in its provider's current line-up. */
export type LineupRole = "flagship" | "mid" | "small" | "previous";

/**
 * Provisional capability class. Per-task tiers are derived from it in tiers.ts,
 * with per-model overrides where a benchmark says otherwise.
 */
export type CapabilityClass = "frontier" | "strong" | "efficient" | "tiny";

export interface ModelEntry {
  /** Stable id used in saved reports and URLs: `<provider>/<slug>`. */
  id: string;
  provider: ProviderId;
  name: string;
  role: LineupRole;
  capability: CapabilityClass;
  openWeight: boolean;
  /** List price for on-demand traffic (for DeepSeek: blended peak/off-peak, see models.ts). */
  standard: RateCard;
  /** Published peak-hour rates, for providers whose `standard` is a computed blend. */
  peak?: RateCard;
  cache: CachePolicy | null;
  deferred: DeferredPricing | null;
  longContext?: LongContextPricing;
  pricingUrl: string;
  /** Date the price was read from pricingUrl (YYYY-MM-DD). */
  checkedOn: string;
  notes?: string;
}
