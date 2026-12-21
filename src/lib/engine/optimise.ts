import { MODELS, getModel } from "@/data/models";
import { tierFor } from "@/data/tiers";
import type { ModelEntry } from "@/data/types";
import { MAX_TIER_FOR, type Tier } from "@/lib/domain";
import type { WorkloadLine } from "@/lib/workload";
import {
  COMMITTED_DISCOUNT,
  EFFICIENT_MAX_MONTHLY_SAVINGS,
  EFFICIENT_MAX_SAVINGS_SHARE,
  HIGH_MONTHLY_SAVINGS,
  ROUTING_SHARE,
} from "./assumptions";
import { cachingPossible, monthlyCost, type Traffic } from "./cost";

/**
 * Levers are applied in this order, each one on the result of the previous:
 *
 * 1. downgrade  - which model to be on is the biggest decision, and every
 *                 other lever is priced on that model. Caching savings on a
 *                 model we are about to replace are never counted.
 * 2. routing    - splits traffic between the main model and a small one;
 *                 the split changes request volume per model, which caching
 *                 hit rates depend on, so it comes before caching.
 * 3. caching    - priced per slice, on the slice's own model and volume.
 * 4. batch      - discounts the deferrable share of each slice, on top of
 *                 cache pricing where the provider lets the discounts stack.
 * 5. commitment - Meterline's flat discount on whatever bill is left.
 *
 * Because each step starts from the previous step's cost, the savings add up
 * exactly to current minus optimised: nothing is counted twice.
 */
export const LEVERS = ["downgrade", "routing", "caching", "batch", "commitment"] as const;
export type Lever = (typeof LEVERS)[number];

/** Levers a team can pull on its own (commitment needs Meterline). */
export const DIY_LEVERS: readonly Lever[] = ["downgrade", "routing", "caching", "batch"];

export interface Slice {
  model: ModelEntry;
  /** Share of the line's requests that go to this slice. */
  share: number;
  caching: boolean;
  deferredShare: number;
}

export interface LeverStep {
  lever: Lever;
  applied: boolean;
  costAfter: number;
  saving: number;
}

export interface Alternative {
  model: ModelEntry;
  tier: Tier | null;
  monthlyCost: number;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface LineResult {
  line: WorkloadLine;
  current: { model: ModelEntry; tier: Tier | null; monthlyCost: number };
  recommended: { model: ModelEntry; tier: Tier | null };
  router: { model: ModelEntry; share: number } | null;
  /** Final pricing plan, after every DIY lever. */
  slices: Slice[];
  steps: LeverStep[];
  /** After all DIY levers. */
  optimisedMonthlyCost: number;
  /** After DIY levers plus Meterline committed capacity. */
  withMeterlineMonthlyCost: number;
  /** Cheapest qualifying options, best first (max 3). */
  alternatives: Alternative[];
  /** The current model's tier is worse than the quality the user asked for. */
  belowRequirement: boolean;
}

export type SavingsBand = "efficient" | "moderate" | "high";

export interface Report {
  lines: LineResult[];
  totals: {
    currentMonthly: number;
    optimisedMonthly: number;
    withMeterlineMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    savingsShare: number;
    byLever: Record<Lever, number>;
  };
  band: SavingsBand;
}

export interface EngineOptions {
  /** Allow recommending a model from a different provider. */
  allowProviderSwitch: boolean;
}

const DEFAULT_OPTIONS: EngineOptions = { allowProviderSwitch: true };

function trafficOf(line: WorkloadLine, share = 1): Traffic {
  return {
    requestsPerMonth: line.requestsPerMonth * share,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    cacheablePrefixShare: line.cacheablePrefixShare,
  };
}

export function planCost(slices: readonly Slice[], line: WorkloadLine): number {
  return slices.reduce(
    (sum, s) =>
      sum + monthlyCost(s.model, trafficOf(line, s.share), { caching: s.caching, deferredShare: s.deferredShare }),
    0,
  );
}

/**
 * How a model is billed before we change anything: automatic caching counts
 * (the provider does it for free), opt-in caching and batching count only if
 * the team says it already does them.
 */
export function baselineSlice(model: ModelEntry, line: WorkloadLine, share = 1): Slice {
  const traffic = trafficOf(line, share);
  const caching = cachingPossible(model, traffic) && (!model.cache?.optIn || line.alreadyCaching);
  const deferredShare = line.alreadyBatching && model.deferred ? line.batchableShare : 0;
  return { model, share, caching, deferredShare };
}

function qualifies(model: ModelEntry, line: WorkloadLine): boolean {
  const tier = tierFor(model, line.taskType);
  return tier !== null && tier <= MAX_TIER_FOR[line.quality];
}

/** The cheapest current small model from the same provider that can take easy requests. */
function pickRouter(main: ModelEntry, line: WorkloadLine): ModelEntry | null {
  const mainCost = planCost([baselineSlice(main, line)], line);
  let best: ModelEntry | null = null;
  let bestCost = mainCost;
  for (const m of MODELS) {
    if (m.provider !== main.provider || m.id === main.id || m.role === "previous") continue;
    if (tierFor(m, line.taskType) === null) continue;
    const cost = planCost([baselineSlice(m, line)], line);
    if (cost < bestCost) {
      best = m;
      bestCost = cost;
    }
  }
  return best;
}

interface Pipeline {
  slices: Slice[];
  router: { model: ModelEntry; share: number } | null;
  /** Cost after downgrade, routing, caching, batch. */
  costs: [number, number, number, number];
}

/** Steps 1-4 for one target model. Each lever is kept only if it lowers the bill. */
function runPipeline(target: ModelEntry, line: WorkloadLine): Pipeline {
  let slices: Slice[] = [baselineSlice(target, line)];
  const afterDowngrade = planCost(slices, line);

  // 2. routing
  let router: Pipeline["router"] = null;
  const small = pickRouter(target, line);
  if (small) {
    const share = ROUTING_SHARE[line.taskType];
    const routed = [baselineSlice(target, line, 1 - share), baselineSlice(small, line, share)];
    if (planCost(routed, line) < afterDowngrade) {
      slices = routed;
      router = { model: small, share };
    }
  }
  const afterRouting = planCost(slices, line);

  // 3. caching, per slice
  slices = slices.map((s) => {
    if (s.caching || !cachingPossible(s.model, trafficOf(line, s.share))) return s;
    const cached = { ...s, caching: true };
    return planCost([cached], line) < planCost([s], line) ? cached : s;
  });
  const afterCaching = planCost(slices, line);

  // 4. batch / off-peak, per slice
  slices = slices.map((s) => {
    if (!s.model.deferred || line.batchableShare <= s.deferredShare) return s;
    const deferred = { ...s, deferredShare: line.batchableShare };
    return planCost([deferred], line) < planCost([s], line) ? deferred : s;
  });
  const afterBatch = planCost(slices, line);

  return { slices, router, costs: [afterDowngrade, afterRouting, afterCaching, afterBatch] };
}

export function optimiseLine(line: WorkloadLine, options: EngineOptions = DEFAULT_OPTIONS): LineResult {
  const current = getModel(line.modelId);
  const currentCost = planCost([baselineSlice(current, line)], line);

  // Candidates: current lineup, meets the quality bar, cheaper than today at list price.
  const candidates = MODELS.filter(
    (m) =>
      m.id !== current.id &&
      m.role !== "previous" &&
      (options.allowProviderSwitch || m.provider === current.provider) &&
      qualifies(m, line) &&
      planCost([baselineSlice(m, line)], line) < currentCost,
  );

  const evaluated = [current, ...candidates].map((model) => ({ model, pipeline: runPipeline(model, line) }));
  // Lowest final cost wins. On a tie, prefer less migration work:
  // the current model, then a model from the same provider.
  const migrationRank = (m: ModelEntry) => (m.id === current.id ? 0 : m.provider === current.provider ? 1 : 2);
  const ranked = [...evaluated].sort((a, b) => {
    const diff = a.pipeline.costs[3] - b.pipeline.costs[3];
    const tolerance = 1e-9 * Math.max(a.pipeline.costs[3], b.pipeline.costs[3], 1);
    return Math.abs(diff) > tolerance ? diff : migrationRank(a.model) - migrationRank(b.model);
  });
  const best = ranked[0];

  const [afterDowngrade, afterRouting, afterCaching, afterBatch] = best.pipeline.costs;
  const withMeterline = afterBatch * (1 - COMMITTED_DISCOUNT);
  const chain = [currentCost, afterDowngrade, afterRouting, afterCaching, afterBatch, withMeterline];
  const steps: LeverStep[] = LEVERS.map((lever, i) => {
    const saving = chain[i] - chain[i + 1];
    return { lever, applied: saving > 1e-9, costAfter: chain[i + 1], saving };
  });

  const currentTier = tierFor(current, line.taskType);
  const alternatives: Alternative[] = ranked
    .filter((e) => e.model.id === current.id || qualifies(e.model, line))
    .slice(0, 3)
    .map((e) => ({
      model: e.model,
      tier: tierFor(e.model, line.taskType),
      monthlyCost: e.pipeline.costs[3],
      isCurrent: e.model.id === current.id,
      isRecommended: e.model.id === best.model.id,
    }));

  return {
    line,
    current: { model: current, tier: currentTier, monthlyCost: currentCost },
    recommended: { model: best.model, tier: tierFor(best.model, line.taskType) },
    router: best.pipeline.router,
    slices: best.pipeline.slices,
    steps,
    optimisedMonthlyCost: afterBatch,
    withMeterlineMonthlyCost: withMeterline,
    alternatives,
    belowRequirement: !qualifies(current, line),
  };
}

export function savingsBand(monthlySavings: number, currentMonthly: number): SavingsBand {
  if (monthlySavings >= HIGH_MONTHLY_SAVINGS) return "high";
  const share = currentMonthly > 0 ? monthlySavings / currentMonthly : 0;
  if (monthlySavings < EFFICIENT_MAX_MONTHLY_SAVINGS || share < EFFICIENT_MAX_SAVINGS_SHARE) return "efficient";
  return "moderate";
}

export function buildReport(lines: readonly WorkloadLine[], options: EngineOptions = DEFAULT_OPTIONS): Report {
  const results = lines.map((l) => optimiseLine(l, options));
  const sum = (f: (r: LineResult) => number) => results.reduce((acc, r) => acc + f(r), 0);

  const currentMonthly = sum((r) => r.current.monthlyCost);
  const optimisedMonthly = sum((r) => r.optimisedMonthlyCost);
  const withMeterlineMonthly = sum((r) => r.withMeterlineMonthlyCost);
  const monthlySavings = currentMonthly - optimisedMonthly;
  const byLever = Object.fromEntries(
    LEVERS.map((lever) => [lever, sum((r) => r.steps.find((s) => s.lever === lever)?.saving ?? 0)]),
  ) as Record<Lever, number>;

  return {
    lines: results,
    totals: {
      currentMonthly,
      optimisedMonthly,
      withMeterlineMonthly,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      savingsShare: currentMonthly > 0 ? monthlySavings / currentMonthly : 0,
      byLever,
    },
    band: savingsBand(monthlySavings, currentMonthly),
  };
}
