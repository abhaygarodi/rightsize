import { PROVIDERS, PROVIDER_LABELS } from "@/lib/domain";
import { DEEPSEEK_PEAK_HOURS_PER_WEEK, MODELS } from "./models";
import type { ModelEntry, RateCard } from "./types";

/**
 * Renders PRICING_SOURCES.md from the catalog. `npm run docs:pricing` writes
 * the file; a test fails if the committed file is out of date.
 */

const usd = (n: number) => `$${Number(n.toFixed(4))}`;

function priceLine(m: ModelEntry, label: string, rates: RateCard): string {
  return `- ${label}: input ${usd(rates.inputPerM)} / output ${usd(rates.outputPerM)} per 1M tokens — ${m.pricingUrl} — checked ${m.checkedOn}`;
}

function modelLines(m: ModelEntry): string[] {
  const lines: string[] = [];
  if (m.peak && m.deferred) {
    lines.push(priceLine(m, `${m.name} (peak hours)`, m.peak));
    lines.push(priceLine(m, `${m.name} (off-peak)`, m.deferred.rates));
    lines.push(
      `  - Engine uses the time-weighted blend (${DEEPSEEK_PEAK_HOURS_PER_WEEK} of 168 hours a week are peak): input ${usd(m.standard.inputPerM)} / output ${usd(m.standard.outputPerM)} / cache hit ${usd(m.standard.cacheReadPerM ?? 0)}`,
    );
  } else {
    lines.push(priceLine(m, m.name, m.standard));
  }

  if (m.cache) {
    const hitPeak = m.peak?.cacheReadPerM;
    const read = usd(hitPeak ?? m.standard.cacheReadPerM ?? m.standard.inputPerM);
    const what =
      m.standard.cacheWritePerM !== undefined
        ? `write ${usd(m.standard.cacheWritePerM)} / read ${read}`
        : `read ${read}${hitPeak !== undefined ? " (peak)" : ""}, no write charge`;
    const how = m.cache.optIn ? "opt-in" : "automatic";
    lines.push(
      `- Prompt caching (${m.name}, ${how}, ${m.cache.ttlMinutes}-min TTL, min ${m.cache.minTokens} tokens): ${what} per 1M tokens — ${m.cache.sourceUrl} — checked ${m.checkedOn}`,
    );
    if (m.cache.note) lines.push(`  - Assumption: ${m.cache.note}`);
  }

  if (m.deferred && !m.peak) {
    const r = m.deferred.rates;
    const cache = r.cacheReadPerM !== undefined ? ` / cache read ${usd(r.cacheReadPerM)}` : "";
    lines.push(
      `- ${m.deferred.label} (${m.name}): input ${usd(r.inputPerM)} / output ${usd(r.outputPerM)}${cache} per 1M tokens — ${m.deferred.sourceUrl} — checked ${m.checkedOn}`,
    );
  }
  if (m.notes) lines.push(`  - Note: ${m.notes}`);
  return lines;
}

export function renderPricingSources(): string {
  const out: string[] = [
    "# Pricing sources",
    "",
    "Every price the cost engine uses, with the official page it came from and the date it was read.",
    "This file is generated from `src/data/models.ts` by `npm run docs:pricing`; a test fails if the two disagree.",
    "All prices are USD per 1M tokens for standard (non-priority) API traffic.",
    "",
  ];
  for (const provider of PROVIDERS) {
    out.push(`## ${PROVIDER_LABELS[provider]}`);
    for (const m of MODELS.filter((x) => x.provider === provider)) out.push(...modelLines(m));
    out.push("");
  }
  return out.join("\n");
}
