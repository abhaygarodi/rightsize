import { DIY_LEVERS, type Lever, type Report } from "@/lib/engine";
import { formatPercent, formatUsd } from "@/lib/format";

export const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Model downgrade",
  routing: "Routing easy requests",
  caching: "Prompt caching",
  batch: "Batch / off-peak",
  commitment: "Meterline committed capacity",
};

/**
 * Monthly savings per lever as bars on one baseline, in the order the levers
 * are applied. One series, so one hue and no legend; Meterline's discount is a
 * separate muted bar because it comes on top of the savings you make yourself.
 * Each row prints its value, so the rows double as the table view; hovering or
 * focusing a row shows the share of today's bill (CSS only, no client JS).
 */
export function LeverChart({ report }: { report: Report }) {
  const { byLever, currentMonthly } = report.totals;
  const rows = [...DIY_LEVERS, "commitment" as const].map((lever) => ({
    lever,
    saving: Math.max(byLever[lever], 0),
    lines: report.lines.filter((l) => l.steps.some((s) => s.lever === lever && s.applied && s.saving > 0)).length,
  }));
  const max = Math.max(...rows.map((r) => r.saving), 0);

  return (
    <section aria-labelledby="levers-heading" className="rounded-xl border border-line bg-surface p-5">
      <h2 id="levers-heading" className="text-lg font-semibold">
        Where the savings come from
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        Monthly savings per lever, applied top to bottom. Each one is priced on what&apos;s left after the one above, so
        nothing is counted twice.
      </p>
      {max === 0 ? (
        <p className="mt-4 text-sm">No lever lowers this bill at these volumes.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map(({ lever, saving, lines }) => {
            const meterline = lever === "commitment";
            const share = currentMonthly > 0 ? saving / currentMonthly : 0;
            const width = saving > 0 ? Math.max((saving / max) * 100, 0.6) : 0;
            const detail =
              saving > 0
                ? `${formatUsd(saving)} a month, ${formatPercent(share)} of today's bill${lines ? `, on ${lines} of ${report.lines.length} lines` : ""}${meterline ? ". Comes on top of your own savings." : "."}`
                : "No saving at these volumes.";
            return (
              <li
                key={lever}
                tabIndex={0}
                aria-label={`${LEVER_LABELS[lever]}: ${detail}`}
                className={`group relative grid grid-cols-[8.5rem_1fr_5.5rem] items-center gap-3 rounded outline-offset-4 sm:grid-cols-[13rem_1fr_6.5rem] ${meterline ? "mt-5 border-t border-dashed border-line pt-4" : ""}`}
              >
                <span className="text-sm leading-tight">
                  {LEVER_LABELS[lever]}
                  {meterline && <span className="block text-xs text-ink-2">on top, via Meterline</span>}
                </span>
                <span className="relative h-5 border-l border-line-strong" aria-hidden="true">
                  {width > 0 && (
                    <span
                      className="absolute inset-y-0 left-0 rounded-r-[4px]"
                      style={{ width: `${width}%`, background: meterline ? "var(--bar-muted)" : "var(--bar)" }}
                    />
                  )}
                </span>
                <span className="tabular text-right text-sm font-medium">{saving > 0 ? formatUsd(saving) : "–"}</span>
                <span
                  role="tooltip"
                  className="pointer-events-none invisible absolute left-1/3 top-full z-10 mt-1 max-w-xs rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink shadow-lg group-hover:visible group-focus:visible"
                >
                  {detail}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
