import { COMMITTED_DISCOUNT, EFFICIENT_MAX_MONTHLY_SAVINGS, EFFICIENT_MAX_SAVINGS_SHARE, type Report } from "@/lib/engine";
import { formatPercent, formatUsd } from "@/lib/format";
import { LeadForm } from "./LeadForm";

/**
 * What we say depends on the result:
 *  - high (≥ $1,000/month): Meterline, prominently, as the way to capture more;
 *  - efficient (< $50/month or < 5%): say so honestly and offer a price-drop alert;
 *  - in between: offer to email the report.
 */
export function BandCallout({ report, reportId, models }: { report: Report; reportId: string; models: string[] }) {
  const t = report.totals;
  const meterlineExtra = t.optimisedMonthly - t.withMeterlineMonthly;

  if (report.band === "efficient") {
    return (
      <section aria-labelledby="callout-heading" className="rounded-xl border border-line bg-good-soft p-5 sm:p-6">
        <h2 id="callout-heading" className="text-xl font-semibold text-ink">
          Your setup is already efficient
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-ink">
          {t.monthlySavings > 0
            ? `We found ${formatUsd(t.monthlySavings)} a month in possible savings (${formatPercent(t.savingsShare)} of the bill). That's below our bar of ${formatUsd(EFFICIENT_MAX_MONTHLY_SAVINGS)} a month or ${formatPercent(EFFICIENT_MAX_SAVINGS_SHARE)}, so it's probably not worth the migration and re-testing work.`
            : "We found no cheaper setup that meets your quality needs: you're on a sensible model for each task, and caching or batching wouldn't lower the bill at these volumes."}{" "}
          We won&apos;t invent savings that aren&apos;t there.
        </p>
        <h3 className="mt-5 font-semibold text-ink">Tell me when prices drop for my stack</h3>
        <p className="mb-3 mt-1 text-sm text-ink-2">
          Providers cut prices several times a year. We&apos;ll re-run this report when prices change for {models.join(", ")} and
          email you only if your savings change.
        </p>
        <LeadForm reportId={reportId} intent="price_alert" submitLabel="Notify me" doneMessage="Done. We'll only email you if prices change for your models." />
      </section>
    );
  }

  if (report.band === "high") {
    return (
      <section aria-labelledby="callout-heading" className="rounded-xl bg-[var(--hero-from)] p-5 text-white sm:p-6">
        <p className="text-sm font-medium text-white/80">Meterline</p>
        <h2 id="callout-heading" className="mt-1 text-2xl font-semibold">
          Get the {formatUsd(t.annualSavings)} a year without the migration work
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-white/85">
          Meterline runs a routing gateway that sends each request to the cheapest model that can handle it, so the model
          changes and routing above happen without rewriting your integration or re-testing every prompt by hand. Its
          committed-use capacity at {COMMITTED_DISCOUNT * 100}% off list price then takes another{" "}
          <strong className="text-white">{formatUsd(meterlineExtra)} a month</strong> off the optimised bill. Book a 20-minute
          call with an engineer to see what that looks like for your traffic.
        </p>
        <div className="mt-5 max-w-2xl">
          <LeadForm
            reportId={reportId}
            intent="call"
            withDetails
            tone="dark"
            submitLabel="Book a call with Meterline"
            doneMessage="Thanks. A Meterline engineer will email you within one working day to find a time."
          />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="callout-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 id="callout-heading" className="text-xl font-semibold">
        Keep this report
      </h2>
      <p className="mb-3 mt-1 text-sm text-ink-2">
        We&apos;ll email you the link so you can come back to it when you plan the changes. With Meterline&apos;s committed
        capacity on top, the bill would drop by another {formatUsd(meterlineExtra)} a month.
      </p>
      <LeadForm reportId={reportId} intent="report" submitLabel="Email me this report" doneMessage="Sent." />
    </section>
  );
}
