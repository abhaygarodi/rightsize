import { lineReason, LEVERS, tradeOff, type LineResult } from "@/lib/engine";
import { PROVIDER_LABELS, QUALITY_LABELS, TASK_LABELS, TIER_LABELS, type Tier } from "@/lib/domain";
import { formatCompact, formatPercent, formatUsd } from "@/lib/format";
import { LEVER_LABELS } from "./LeverChart";

const tierLabel = (t: Tier | null) => (t ? TIER_LABELS[t] : "Not rated");

/** "with routing, caching and batch" from the levers that were applied after the model choice. */
function planSummary(r: LineResult): string {
  const applied = r.steps.filter((s) => s.applied && s.saving > 0 && s.lever !== "downgrade" && s.lever !== "commitment");
  const names = applied.map((s) =>
    s.lever === "routing" && r.router
      ? `${formatPercent(r.router.share)} of requests routed to ${r.router.model.name}`
      : s.lever === "caching"
        ? "prompt caching"
        : r.slices.some((x) => x.deferredShare > 0 && x.model.deferred?.label === "Off-peak pricing")
          ? "off-peak pricing"
          : "batch pricing",
  );
  if (names.length === 0) return "";
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function LineCard({ result: r, index }: { result: LineResult; index: number }) {
  const line = r.line;
  const saved = r.current.monthlyCost - r.optimisedMonthlyCost;
  const switched = r.recommended.model.id !== r.current.model.id;
  const plan = planSummary(r);
  const title = line.label || `${TASK_LABELS[line.taskType]} on ${r.current.model.name}`;
  const headingId = `line-${index}-heading`;

  return (
    <article aria-labelledby={headingId} className="rounded-xl border border-line bg-surface p-5">
      <h3 id={headingId} className="text-lg font-semibold">
        {title}
      </h3>
      <p className="mt-1 text-sm text-ink-2">
        {TASK_LABELS[line.taskType]} · {formatCompact(line.requestsPerMonth)} requests/month ·{" "}
        {line.avgInputTokens.toLocaleString("en-US")} in / {line.avgOutputTokens.toLocaleString("en-US")} out tokens ·{" "}
        {QUALITY_LABELS[line.quality]}
      </p>

      <div className="mt-4 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr_auto_auto]">
        <div className="rounded-lg bg-surface-2 p-3">
          <p className="text-xs text-ink-2">Today</p>
          <p className="font-medium">{r.current.model.name}</p>
          <p className="tabular text-sm">{formatUsd(r.current.monthlyCost)}/month</p>
        </div>
        <span aria-hidden="true" className="hidden self-center text-ink-2 sm:block">
          →
        </span>
        <div className="rounded-lg bg-accent-soft p-3">
          <p className="text-xs text-link">Recommended</p>
          <p className="font-medium">{switched ? r.recommended.model.name : `Keep ${r.current.model.name}`}</p>
          {plan && <p className="text-sm text-ink-2">with {plan}</p>}
          <p className="tabular text-sm">{formatUsd(r.optimisedMonthlyCost)}/month</p>
        </div>
        <span aria-hidden="true" className="hidden self-center text-ink-2 sm:block">
          →
        </span>
        <div className="rounded-lg border border-line p-3">
          <p className="text-xs text-ink-2">Saves</p>
          <p className="tabular text-xl font-semibold">{formatUsd(saved)}/mo</p>
          <p className="text-sm text-ink-2">{r.current.monthlyCost > 0 ? formatPercent(saved / r.current.monthlyCost) : "0%"}</p>
        </div>
      </div>

      <p className="mt-4 text-sm">{lineReason(r)}</p>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-link">Lever by lever</summary>
        <table className="mt-3 w-full text-left">
          <caption className="sr-only">Monthly cost after each lever for {title}</caption>
          <thead>
            <tr className="border-b border-line text-ink-2">
              <th scope="col" className="py-1.5 pr-3 font-normal">Lever</th>
              <th scope="col" className="py-1.5 pr-3 text-right font-normal">Saves / month</th>
              <th scope="col" className="py-1.5 text-right font-normal">Cost after</th>
            </tr>
          </thead>
          <tbody className="tabular">
            <tr className="border-b border-line">
              <td className="py-1.5 pr-3">Today, at list price</td>
              <td className="py-1.5 pr-3 text-right">–</td>
              <td className="py-1.5 text-right">{formatUsd(r.current.monthlyCost)}</td>
            </tr>
            {LEVERS.map((lever) => {
              const step = r.steps.find((s) => s.lever === lever);
              const helps = step && step.applied && step.saving > 0;
              return (
                <tr key={lever} className="border-b border-line last:border-0">
                  <td className="py-1.5 pr-3">
                    {LEVER_LABELS[lever]}
                    {lever === "commitment" && <span className="text-ink-2"> (on top)</span>}
                  </td>
                  <td className="py-1.5 pr-3 text-right">{helps ? formatUsd(step.saving) : "no saving"}</td>
                  <td className="py-1.5 text-right">{step ? formatUsd(step.costAfter) : "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>

      {/* Small screens: one card per option. The table below takes over from the sm breakpoint. */}
      <div className="mt-4 sm:hidden">
        <h4 className="mb-2 text-sm font-medium">Top options for this line</h4>
        <ul className="space-y-2">
          {r.alternatives.map((alt) => (
            <li key={alt.model.id} className="rounded-lg border border-line p-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{alt.model.name}</span>
                <span className="tabular">{formatUsd(alt.monthlyCost)}/mo</span>
              </div>
              <p className="text-xs text-ink-2">
                {PROVIDER_LABELS[alt.model.provider]} · {tierLabel(alt.tier)} for {TASK_LABELS[line.taskType].toLowerCase()}
                {alt.isRecommended ? " · recommended" : alt.isCurrent ? " · current" : ""}
              </p>
              <p className="mt-1 text-ink-2">{tradeOff(alt, r)}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 hidden sm:block">
        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left font-medium">Top options for this line</caption>
          <thead>
            <tr className="border-b border-line text-ink-2">
              <th scope="col" className="py-1.5 pr-3 font-normal">Model</th>
              <th scope="col" className="py-1.5 pr-3 font-normal">Quality for {TASK_LABELS[line.taskType].toLowerCase()}</th>
              <th scope="col" className="py-1.5 pr-3 text-right font-normal">Cost / month with levers</th>
              <th scope="col" className="py-1.5 font-normal">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {r.alternatives.map((alt) => (
              <tr key={alt.model.id} className="border-b border-line align-top last:border-0">
                <td className="py-2 pr-3">
                  <span className="font-medium">{alt.model.name}</span>
                  <span className="block text-xs text-ink-2">
                    {PROVIDER_LABELS[alt.model.provider]}
                    {alt.isRecommended ? " · recommended" : alt.isCurrent ? " · current" : ""}
                  </span>
                </td>
                <td className="py-2 pr-3">{tierLabel(alt.tier)}</td>
                <td className="tabular py-2 pr-3 text-right">{formatUsd(alt.monthlyCost)}</td>
                <td className="py-2 text-ink-2">{tradeOff(alt, r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
