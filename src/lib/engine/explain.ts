import { PROVIDER_LABELS, QUALITY_LABELS, TASK_LABELS, TIER_LABELS } from "@/lib/domain";
import { formatCompact, formatPercent, formatUsd } from "@/lib/format";
import type { Alternative, LineResult } from "./optimise";

/**
 * Deterministic one-sentence reasons. No LLM here: the same numbers must
 * always produce the same words, and every claim must come from the engine.
 */

export function lineReason(r: LineResult): string {
  const task = TASK_LABELS[r.line.taskType].toLowerCase();
  const quality = QUALITY_LABELS[r.line.quality].toLowerCase();
  const saved = r.current.monthlyCost - r.optimisedMonthlyCost;
  const switched = r.recommended.model.id !== r.current.model.id;

  if (r.belowRequirement && !switched) {
    return `${r.current.model.name} is rated below "${quality}" for ${task}, so we would not cut its cost; check the quality first.`;
  }

  if (switched) {
    const tier = r.recommended.tier ? TIER_LABELS[r.recommended.tier].toLowerCase() : "unrated";
    const pct = formatPercent(saved / r.current.monthlyCost);
    return `${r.recommended.model.name} is ${tier}-tier for ${task}, which meets "${quality}", and with the levers below this line costs ${pct} less (${formatUsd(saved)}/month).`;
  }

  const top = [...r.steps]
    .filter((s) => s.lever !== "commitment" && s.applied)
    .sort((a, b) => b.saving - a.saving)[0];
  if (!top) {
    return `${r.current.model.name} is already the cheapest model that meets "${quality}" for ${task}, and caching or batching would not lower the bill at this volume.`;
  }
  const how: Record<string, string> = {
    routing: r.router
      ? `sending ${formatPercent(r.router.share)} of easy requests to ${r.router.model.name}`
      : "routing easy requests to a small model",
    caching: `caching the ${formatCompact(r.line.avgInputTokens * r.line.cacheablePrefixShare)}-token repeated prefix`,
    batch: `moving the ${formatPercent(r.line.batchableShare)} of requests that can wait to discounted deferred pricing`,
  };
  return `No cheaper model meets "${quality}" for ${task}, so keep ${r.current.model.name} and save ${formatUsd(saved)}/month mainly by ${how[top.lever]}.`;
}

/** Short trade-off note for the top-3 comparison table. */
export function tradeOff(alt: Alternative, r: LineResult): string {
  if (alt.isCurrent) return "No migration work.";
  const notes: string[] = [];
  if (alt.model.provider !== r.current.model.provider) {
    notes.push(`New provider (${PROVIDER_LABELS[alt.model.provider]}): new key, new contract, re-test prompts`);
  } else {
    notes.push("Same provider and SDK: change the model name and re-test");
  }
  if (alt.tier && r.current.tier && alt.tier > r.current.tier) {
    notes.push(`one quality tier below ${r.current.model.name} for this task`);
  }
  if (alt.model.openWeight) notes.push("open weights, so you can self-host later");
  if (!alt.model.deferred && r.line.batchableShare > 0) notes.push("no batch discount");
  return `${notes.join("; ")}.`;
}
