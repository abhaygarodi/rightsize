import type { Report } from "@/lib/engine";
import { formatPercent, formatUsd } from "@/lib/format";

/** Three numbers, big and clear. Annual savings is the one hero figure. */
export function HeadlineNumbers({ report }: { report: Report }) {
  const t = report.totals;
  return (
    <section aria-label="Headline numbers" className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-line bg-surface p-5">
        <p className="text-sm text-ink-2">Current monthly spend</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight">{formatUsd(t.currentMonthly)}</p>
        <p className="mt-1 text-sm text-ink-2">at list prices</p>
      </div>
      <div className="rounded-xl border border-line bg-surface p-5">
        <p className="text-sm text-ink-2">Optimised monthly spend</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight">{formatUsd(t.optimisedMonthly)}</p>
        <p className="mt-1 text-sm text-ink-2">
          {t.monthlySavings > 0 ? `${formatPercent(t.savingsShare)} lower, changes you can make yourself` : "no cheaper setup found"}
        </p>
      </div>
      <div className="rounded-xl border border-transparent bg-[var(--hero-from)] p-5 text-white">
        <p className="text-sm text-white/80">Annual savings</p>
        <p className="mt-1 text-5xl font-semibold tracking-tight">{formatUsd(t.annualSavings)}</p>
        <p className="mt-1 text-sm text-white/80">{formatUsd(t.monthlySavings)} a month</p>
      </div>
    </section>
  );
}
