import type { CachePolicy, DeferredPricing, ModelEntry, RateCard } from "./types";

/**
 * The pricing catalog. Every number here is copied from the official page in
 * `pricingUrl` on `checkedOn`. PRICING_SOURCES.md is generated from this file
 * (`npm run docs`), so the doc and the engine cannot drift apart.
 */

const CHECKED = "2026-12-21";

// ---------------------------------------------------------------- OpenAI
const OPENAI_PRICING = "https://developers.openai.com/api/docs/pricing";
const OPENAI_CACHE_DOCS = "https://developers.openai.com/api/docs/guides/prompt-caching";
/** GPT-5.6 and later: automatic, 1,024-token minimum, entries live at least 30 minutes. */
const OPENAI_CACHE: CachePolicy = {
  optIn: false,
  ttlMinutes: 30,
  minTokens: 1024,
  sourceUrl: OPENAI_CACHE_DOCS,
};
/** Earlier models: entries last about 5-10 minutes of inactivity; minimum varies with request settings. */
const OPENAI_CACHE_LEGACY: CachePolicy = {
  optIn: false,
  ttlMinutes: 5,
  minTokens: 1024,
  sourceUrl: OPENAI_CACHE_DOCS,
  note: "Minimum varies by request settings on pre-5.6 models; 1,024 tokens assumed.",
};
function openaiBatch(rates: RateCard): DeferredPricing {
  return { label: "Batch API", rates, maxDelayHours: 24, sourceUrl: OPENAI_PRICING };
}

// ---------------------------------------------------------------- Anthropic
const ANTHROPIC_PRICING = "https://platform.claude.com/docs/en/about-claude/pricing";
const ANTHROPIC_CACHE_DOCS = "https://platform.claude.com/docs/en/build-with-claude/prompt-caching";
function anthropicCache(minTokens: number): CachePolicy {
  // Opt-in via cache_control; 5-minute TTL; writes cost 1.25x base input.
  return { optIn: true, ttlMinutes: 5, minTokens, sourceUrl: ANTHROPIC_CACHE_DOCS };
}
function anthropicBatch(rates: RateCard): DeferredPricing {
  // 50% off every token category, cache reads and writes included (discounts stack).
  return { label: "Batch API", rates, maxDelayHours: 24, sourceUrl: ANTHROPIC_PRICING };
}

// ---------------------------------------------------------------- Google
const GOOGLE_PRICING = "https://aistudio.google.com/docs/pricing";
const GOOGLE_CACHE_DOCS = "https://aistudio.google.com/docs/caching";
/**
 * Implicit caching is on by default for Gemini 2.5 and newer, billed at the
 * context-caching rate. Google calls it opportunistic with no guaranteed
 * retention (best-effort TTL up to 24 h), so we assume only 5 minutes.
 */
function googleCache(minTokens: number, note?: string): CachePolicy {
  return { optIn: false, ttlMinutes: 5, minTokens, sourceUrl: GOOGLE_CACHE_DOCS, ...(note && { note }) };
}
const GOOGLE_CACHE_NOTE = "Implicit cache: no guaranteed retention; 5-minute TTL assumed.";
function googleBatch(rates: RateCard): DeferredPricing {
  return { label: "Batch API", rates, maxDelayHours: 24, sourceUrl: GOOGLE_PRICING };
}

// ---------------------------------------------------------------- Mistral
const MISTRAL_PRICING = "https://docs.mistral.ai/inference/pricing";
const MISTRAL_CACHE: CachePolicy = {
  optIn: false,
  ttlMinutes: 5,
  minTokens: 1024,
  sourceUrl: MISTRAL_PRICING,
  note: "Page lists cached-input prices only; automatic caching, 5-minute TTL and 1,024-token minimum are assumptions.",
};
function mistralBatch(standard: RateCard): DeferredPricing {
  // mistral.ai/pricing: "batch processing reduces the price by 50%".
  return {
    label: "Batch API",
    rates: halve(standard),
    maxDelayHours: 24,
    sourceUrl: "https://mistral.ai/pricing",
  };
}

// ---------------------------------------------------------------- DeepSeek
const DEEPSEEK_PRICING = "https://api-docs.deepseek.com/quick_start/pricing";
/**
 * DeepSeek charges double during peak hours (01:00-04:00 and 06:00-10:00 UTC,
 * Mon-Fri = 35 of 168 hours a week). We assume traffic is spread evenly across
 * the week, so the "standard" price is the time-weighted blend. Deferrable
 * traffic can be moved entirely off-peak, which is DeepSeek's equivalent of a
 * batch discount.
 */
export const DEEPSEEK_PEAK_HOURS_PER_WEEK = 35;
const PEAK_SHARE = DEEPSEEK_PEAK_HOURS_PER_WEEK / 168;
function blendPeak(peak: RateCard, offPeak: RateCard): RateCard {
  const mix = (p: number, o: number) => PEAK_SHARE * p + (1 - PEAK_SHARE) * o;
  return {
    inputPerM: mix(peak.inputPerM, offPeak.inputPerM),
    outputPerM: mix(peak.outputPerM, offPeak.outputPerM),
    cacheReadPerM: mix(peak.cacheReadPerM ?? 0, offPeak.cacheReadPerM ?? 0),
  };
}
const DEEPSEEK_CACHE: CachePolicy = {
  optIn: false, // "enabled by default for all users"
  ttlMinutes: 60,
  minTokens: 64,
  sourceUrl: "https://api-docs.deepseek.com/guides/kv_cache",
  note: "Docs say unused entries clear within hours to days and give no minimum; 60-minute TTL and 64-token minimum are assumptions.",
};
function deepseekOffPeak(offPeak: RateCard): DeferredPricing {
  // Longest peak block is 4 hours, so a deferred request waits at most ~4h.
  return { label: "Off-peak pricing", rates: offPeak, maxDelayHours: 4, sourceUrl: DEEPSEEK_PRICING };
}

// ---------------------------------------------------------------- Groq
const GROQ_MODELS = "https://console.groq.com/docs/models";
const GROQ_CACHE: CachePolicy = {
  optIn: false,
  ttlMinutes: 5,
  minTokens: 1024,
  sourceUrl: "https://console.groq.com/docs/prompt-caching",
  note: "Docs: 50% discount on cached input for gpt-oss models. TTL and minimum not checked; 5 minutes and 1,024 tokens assumed.",
};
function groqBatch(standard: RateCard): DeferredPricing {
  // 50% off (docs/batch). Whether the cache discount stacks with batch is not
  // documented on the pages we read, so we assume it does not (the cautious choice).
  return {
    label: "Batch API",
    rates: {
      inputPerM: standard.inputPerM / 2,
      outputPerM: standard.outputPerM / 2,
      cacheReadPerM: standard.cacheReadPerM,
    },
    maxDelayHours: 24,
    sourceUrl: "https://console.groq.com/docs/batch",
  };
}

// ---------------------------------------------------------------- Together
const TOGETHER_PRICING = "https://www.together.ai/pricing";
const TOGETHER_CACHE: CachePolicy = {
  optIn: false,
  ttlMinutes: 5,
  minTokens: 1024,
  sourceUrl: TOGETHER_PRICING,
  note: "Page lists cached-input prices only; automatic caching, 5-minute TTL and 1,024-token minimum are assumptions.",
};

function halve(r: RateCard): RateCard {
  return {
    inputPerM: r.inputPerM / 2,
    outputPerM: r.outputPerM / 2,
    ...(r.cacheReadPerM !== undefined && { cacheReadPerM: r.cacheReadPerM / 2 }),
    ...(r.cacheWritePerM !== undefined && { cacheWritePerM: r.cacheWritePerM / 2 }),
  };
}

const DEEPSEEK_PRO_PEAK: RateCard = { inputPerM: 1.32, outputPerM: 3.96, cacheReadPerM: 0.044 };
const DEEPSEEK_PRO_OFF: RateCard = { inputPerM: 0.66, outputPerM: 1.98, cacheReadPerM: 0.022 };
const DEEPSEEK_FLASH_PEAK: RateCard = { inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006 };
const DEEPSEEK_FLASH_OFF: RateCard = { inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.003 };

const MISTRAL_LARGE_4: RateCard = { inputPerM: 0.7, outputPerM: 2.1, cacheReadPerM: 0.07 };
const MISTRAL_5_FLASH: RateCard = { inputPerM: 0.21, outputPerM: 0.6, cacheReadPerM: 0.025 };
const MISTRAL_5_NANO: RateCard = { inputPerM: 0.105, outputPerM: 0.3, cacheReadPerM: 0.0125 };
const MISTRAL_SMALL_4: RateCard = { inputPerM: 0.15, outputPerM: 0.6 };

const GPT_OSS_120B: RateCard = { inputPerM: 0.33, outputPerM: 0.71, cacheReadPerM: 0.165 };
const GPT_OSS_20B: RateCard = { inputPerM: 0.17, outputPerM: 0.36, cacheReadPerM: 0.085 };

export const MODELS: readonly ModelEntry[] = [
  // ------------------------------------------------------------ OpenAI
  {
    id: "openai/gpt-6.3-astra",
    provider: "openai",
    name: "GPT-6.3 Astra",
    role: "flagship",
    capability: "frontier",
    openWeight: false,
    standard: { inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.4 },
    cache: OPENAI_CACHE,
    deferred: openaiBatch({ inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2 }),
    // Page example: long-context input $16 / output $60 above 272K input tokens.
    longContext: { aboveInputTokens: 272_000, inputMultiplier: 2, outputMultiplier: 1.5 },
    pricingUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    role: "mid",
    capability: "strong",
    openWeight: false,
    standard: { inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1 },
    cache: OPENAI_CACHE,
    deferred: openaiBatch({ inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.05 }),
    pricingUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-6.1-terra",
    provider: "openai",
    name: "GPT-6.1 Terra",
    role: "mid",
    capability: "efficient",
    openWeight: false,
    standard: { inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.05 },
    cache: OPENAI_CACHE,
    deferred: openaiBatch({ inputPerM: 0.5, outputPerM: 2.5, cacheReadPerM: 0.025 }),
    pricingUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    role: "small",
    capability: "efficient",
    openWeight: false,
    standard: { inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01 },
    cache: OPENAI_CACHE,
    deferred: openaiBatch({ inputPerM: 0.05, outputPerM: 0.25, cacheReadPerM: 0.005 }),
    pricingUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-5.6-sol",
    provider: "openai",
    name: "GPT-5.6 Sol",
    role: "previous",
    capability: "strong",
    openWeight: false,
    standard: { inputPerM: 5, outputPerM: 30, cacheReadPerM: 0.5 },
    cache: OPENAI_CACHE,
    deferred: openaiBatch({ inputPerM: 2.5, outputPerM: 15, cacheReadPerM: 0.25 }),
    pricingUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-5.4-mini",
    provider: "openai",
    name: "GPT-5.4 mini",
    role: "previous",
    capability: "efficient",
    openWeight: false,
    standard: { inputPerM: 0.75, outputPerM: 4.5, cacheReadPerM: 0.075 },
    cache: OPENAI_CACHE_LEGACY,
    deferred: openaiBatch({ inputPerM: 0.375, outputPerM: 2.25, cacheReadPerM: 0.0375 }),
    pricingUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-5.4-nano",
    provider: "openai",
    name: "GPT-5.4 nano",
    role: "previous",
    capability: "tiny",
    openWeight: false,
    standard: { inputPerM: 0.2, outputPerM: 1.25, cacheReadPerM: 0.02 },
    cache: OPENAI_CACHE_LEGACY,
    deferred: openaiBatch({ inputPerM: 0.1, outputPerM: 0.625, cacheReadPerM: 0.01 }),
    pricingUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },

  // ------------------------------------------------------------ Anthropic
  {
    id: "anthropic/claude-fable-5.2",
    provider: "anthropic",
    name: "Claude Fable 5.2",
    role: "flagship",
    capability: "frontier",
    openWeight: false,
    standard: { inputPerM: 8, outputPerM: 40, cacheWritePerM: 10, cacheReadPerM: 0.2 },
    cache: anthropicCache(512),
    deferred: anthropicBatch({ inputPerM: 4, outputPerM: 20, cacheWritePerM: 5, cacheReadPerM: 0.1 }),
    pricingUrl: ANTHROPIC_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "anthropic/claude-opus-5.5",
    provider: "anthropic",
    name: "Claude Opus 5.5",
    role: "flagship",
    capability: "frontier",
    openWeight: false,
    standard: { inputPerM: 4, outputPerM: 20, cacheWritePerM: 5, cacheReadPerM: 0.2 },
    cache: anthropicCache(512),
    deferred: anthropicBatch({ inputPerM: 2, outputPerM: 10, cacheWritePerM: 2.5, cacheReadPerM: 0.1 }),
    pricingUrl: ANTHROPIC_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "anthropic/claude-sonnet-5.5",
    provider: "anthropic",
    name: "Claude Sonnet 5.5",
    role: "mid",
    capability: "strong",
    openWeight: false,
    standard: { inputPerM: 2, outputPerM: 10, cacheWritePerM: 2.5, cacheReadPerM: 0.1 },
    cache: anthropicCache(512),
    deferred: anthropicBatch({ inputPerM: 1, outputPerM: 5, cacheWritePerM: 1.25, cacheReadPerM: 0.05 }),
    pricingUrl: ANTHROPIC_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "anthropic/claude-haiku-5.5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    role: "small",
    capability: "efficient",
    openWeight: false,
    standard: { inputPerM: 0.1, outputPerM: 0.5, cacheWritePerM: 0.125, cacheReadPerM: 0.01 },
    cache: anthropicCache(512),
    deferred: anthropicBatch({ inputPerM: 0.05, outputPerM: 0.25, cacheWritePerM: 0.0625, cacheReadPerM: 0.005 }),
    // Prompts over 100K tokens pay 5x on every category ($0.50 / $2.50).
    longContext: { aboveInputTokens: 100_000, inputMultiplier: 5, outputMultiplier: 5 },
    pricingUrl: ANTHROPIC_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "anthropic/claude-opus-4.8",
    provider: "anthropic",
    name: "Claude Opus 4.8",
    role: "previous",
    capability: "strong",
    openWeight: false,
    standard: { inputPerM: 5, outputPerM: 25, cacheWritePerM: 6.25, cacheReadPerM: 0.5 },
    cache: anthropicCache(1024),
    deferred: anthropicBatch({ inputPerM: 2.5, outputPerM: 12.5, cacheWritePerM: 3.125, cacheReadPerM: 0.25 }),
    pricingUrl: ANTHROPIC_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "anthropic/claude-sonnet-4.6",
    provider: "anthropic",
    name: "Claude Sonnet 4.6",
    role: "previous",
    capability: "strong",
    openWeight: false,
    standard: { inputPerM: 3, outputPerM: 15, cacheWritePerM: 3.75, cacheReadPerM: 0.3 },
    cache: anthropicCache(1024),
    deferred: anthropicBatch({ inputPerM: 1.5, outputPerM: 7.5, cacheWritePerM: 1.875, cacheReadPerM: 0.15 }),
    pricingUrl: ANTHROPIC_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "anthropic/claude-haiku-4.5",
    provider: "anthropic",
    name: "Claude Haiku 4.5",
    role: "previous",
    capability: "efficient",
    openWeight: false,
    standard: { inputPerM: 1, outputPerM: 5, cacheWritePerM: 1.25, cacheReadPerM: 0.1 },
    cache: anthropicCache(4096),
    deferred: anthropicBatch({ inputPerM: 0.5, outputPerM: 2.5, cacheWritePerM: 0.625, cacheReadPerM: 0.05 }),
    pricingUrl: ANTHROPIC_PRICING,
    checkedOn: CHECKED,
  },

  // ------------------------------------------------------------ Google
  {
    id: "google/gemini-4-carbon",
    provider: "google",
    name: "Gemini Carbon",
    role: "flagship",
    capability: "frontier",
    openWeight: false,
    standard: { inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2 },
    cache: googleCache(4096, GOOGLE_CACHE_NOTE),
    deferred: googleBatch({ inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1 }),
    pricingUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "google/gemini-4-neon",
    provider: "google",
    name: "Gemini Neon",
    role: "mid",
    capability: "frontier",
    openWeight: false,
    standard: { inputPerM: 3, outputPerM: 15, cacheReadPerM: 0.15 },
    cache: googleCache(4096, GOOGLE_CACHE_NOTE),
    deferred: googleBatch({ inputPerM: 1.5, outputPerM: 7.5, cacheReadPerM: 0.075 }),
    pricingUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "google/gemini-helium",
    provider: "google",
    name: "Gemini Helium",
    role: "mid",
    capability: "strong",
    openWeight: false,
    standard: { inputPerM: 1.5, outputPerM: 7.5, cacheReadPerM: 0.075 },
    cache: googleCache(4096, GOOGLE_CACHE_NOTE),
    deferred: googleBatch({ inputPerM: 0.75, outputPerM: 3.75, cacheReadPerM: 0.0375 }),
    pricingUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "google/gemini-3.8-flash",
    provider: "google",
    name: "Gemini 3.8 Flash",
    role: "previous",
    capability: "efficient",
    openWeight: false,
    // Price from 2027-01-01. Until 2026-12-31 it is half this ($0.75 / $3.75).
    standard: { inputPerM: 1.5, outputPerM: 7.5, cacheReadPerM: 0.15 },
    cache: googleCache(4096, GOOGLE_CACHE_NOTE),
    deferred: googleBatch({ inputPerM: 0.75, outputPerM: 3.75, cacheReadPerM: 0.075 }),
    pricingUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
    notes: "Uses the price that takes effect on 2027-01-01, because reports project the coming months.",
  },
  {
    id: "google/gemini-3.5-flash-lite",
    provider: "google",
    name: "Gemini 3.5 Flash-Lite",
    role: "small",
    capability: "efficient",
    openWeight: false,
    standard: { inputPerM: 0.3, outputPerM: 2.5, cacheReadPerM: 0.03 },
    cache: googleCache(4096, "Minimum not listed for 3.5 Flash-Lite; 4,096 assumed (same as Gemini 4). No guaranteed retention; 5-minute TTL assumed."),
    deferred: googleBatch({ inputPerM: 0.15, outputPerM: 1.25, cacheReadPerM: 0.015 }),
    pricingUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "google/gemini-3.1-pro-preview",
    provider: "google",
    name: "Gemini 3.1 Pro (preview)",
    role: "previous",
    capability: "strong",
    openWeight: false,
    standard: { inputPerM: 2, outputPerM: 12, cacheReadPerM: 0.2 },
    cache: googleCache(4096, GOOGLE_CACHE_NOTE),
    // Batch cache rate is "same as standard" on the pricing page.
    deferred: googleBatch({ inputPerM: 1, outputPerM: 6, cacheReadPerM: 0.2 }),
    longContext: { aboveInputTokens: 200_000, inputMultiplier: 2, outputMultiplier: 1.5 },
    pricingUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "google/gemini-2.5-flash-lite",
    provider: "google",
    name: "Gemini 2.5 Flash-Lite",
    role: "previous",
    capability: "tiny",
    openWeight: false,
    standard: { inputPerM: 0.1, outputPerM: 0.4, cacheReadPerM: 0.01 },
    cache: googleCache(2048, GOOGLE_CACHE_NOTE),
    deferred: googleBatch({ inputPerM: 0.05, outputPerM: 0.2, cacheReadPerM: 0.01 }),
    pricingUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
  },

  // ------------------------------------------------------------ Mistral
  {
    id: "mistral/mistral-large-4",
    provider: "mistral",
    name: "Mistral Large 4",
    role: "flagship",
    capability: "strong",
    openWeight: false,
    standard: MISTRAL_LARGE_4,
    cache: MISTRAL_CACHE,
    deferred: mistralBatch(MISTRAL_LARGE_4),
    pricingUrl: MISTRAL_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "mistral/mistral-5-flash",
    provider: "mistral",
    name: "Mistral 5 Flash",
    role: "mid",
    capability: "efficient",
    openWeight: false,
    standard: MISTRAL_5_FLASH,
    cache: MISTRAL_CACHE,
    deferred: mistralBatch(MISTRAL_5_FLASH),
    pricingUrl: MISTRAL_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "mistral/mistral-5-nano",
    provider: "mistral",
    name: "Mistral 5 Nano",
    role: "small",
    capability: "tiny",
    openWeight: false,
    standard: MISTRAL_5_NANO,
    cache: MISTRAL_CACHE,
    deferred: mistralBatch(MISTRAL_5_NANO),
    pricingUrl: MISTRAL_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "mistral/mistral-small-4",
    provider: "mistral",
    name: "Mistral Small 4",
    role: "previous",
    capability: "efficient",
    openWeight: false,
    standard: MISTRAL_SMALL_4,
    cache: null, // no cached-input price listed
    deferred: mistralBatch(MISTRAL_SMALL_4),
    pricingUrl: MISTRAL_PRICING,
    checkedOn: CHECKED,
  },

  // ------------------------------------------------------------ DeepSeek
  {
    id: "deepseek/deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro",
    role: "flagship",
    capability: "strong",
    openWeight: true,
    standard: blendPeak(DEEPSEEK_PRO_PEAK, DEEPSEEK_PRO_OFF),
    peak: DEEPSEEK_PRO_PEAK,
    cache: DEEPSEEK_CACHE,
    deferred: deepseekOffPeak(DEEPSEEK_PRO_OFF),
    pricingUrl: DEEPSEEK_PRICING,
    checkedOn: CHECKED,
    notes: "Peak $1.32 / $3.96 (cache hit $0.044); off-peak half that. Standard price is the time-weighted blend.",
  },
  {
    id: "deepseek/deepseek-flash",
    provider: "deepseek",
    name: "DeepSeek V4.1 Flash",
    role: "small",
    capability: "efficient",
    openWeight: true,
    standard: blendPeak(DEEPSEEK_FLASH_PEAK, DEEPSEEK_FLASH_OFF),
    peak: DEEPSEEK_FLASH_PEAK,
    cache: DEEPSEEK_CACHE,
    deferred: deepseekOffPeak(DEEPSEEK_FLASH_OFF),
    pricingUrl: DEEPSEEK_PRICING,
    checkedOn: CHECKED,
    notes: "Peak $0.30 / $1.20 (cache hit $0.006); off-peak half that. Standard price is the time-weighted blend.",
  },

  // ------------------------------------------------------------ Groq (open-weight)
  {
    id: "groq/gpt-oss-120b",
    provider: "groq",
    name: "gpt-oss-120b on Groq",
    role: "flagship",
    capability: "efficient",
    openWeight: true,
    standard: GPT_OSS_120B,
    cache: GROQ_CACHE,
    deferred: groqBatch(GPT_OSS_120B),
    pricingUrl: GROQ_MODELS,
    checkedOn: CHECKED,
  },
  {
    id: "groq/gpt-oss-20b",
    provider: "groq",
    name: "gpt-oss-20b on Groq",
    role: "small",
    capability: "tiny",
    openWeight: true,
    standard: GPT_OSS_20B,
    cache: GROQ_CACHE,
    deferred: groqBatch(GPT_OSS_20B),
    pricingUrl: GROQ_MODELS,
    checkedOn: CHECKED,
  },

  // ------------------------------------------------------------ Together AI (open-weight)
  {
    id: "together/kimi-k3.1-pro",
    provider: "together",
    name: "Kimi K3.1 Pro on Together",
    role: "flagship",
    capability: "strong",
    openWeight: true,
    standard: { inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.2 },
    cache: TOGETHER_CACHE,
    deferred: null, // Together's batch discount covers only selected audio models
    pricingUrl: TOGETHER_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "together/deepseek-v4.1-flash",
    provider: "together",
    name: "DeepSeek V4.1 Flash on Together",
    role: "mid",
    capability: "efficient",
    openWeight: true,
    standard: { inputPerM: 0.24, outputPerM: 0.96, cacheReadPerM: 0.0048 },
    cache: TOGETHER_CACHE,
    deferred: null,
    pricingUrl: TOGETHER_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "together/qwen3.5-9b",
    provider: "together",
    name: "Qwen3.5 9B on Together",
    role: "small",
    capability: "tiny",
    openWeight: true,
    standard: { inputPerM: 0.17, outputPerM: 0.25 },
    cache: null, // no cached-input price listed
    deferred: null,
    pricingUrl: TOGETHER_PRICING,
    checkedOn: CHECKED,
  },
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelEntry {
  const model = BY_ID.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

export function findModel(id: string): ModelEntry | undefined {
  return BY_ID.get(id);
}

export const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

/** The most recent date any price in the catalog was checked; shown on every report. */
export const LATEST_PRICE_CHECK = MODELS.reduce((latest, m) => (m.checkedOn > latest ? m.checkedOn : latest), "");
