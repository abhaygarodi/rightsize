import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LATEST_PRICE_CHECK } from "@/data/models";
import { BandCallout } from "@/components/report/BandCallout";
import { HeadlineNumbers } from "@/components/report/HeadlineNumbers";
import { LeadForm } from "@/components/report/LeadForm";
import { LeverChart } from "@/components/report/LeverChart";
import { LineCard } from "@/components/report/LineCard";
import { Methodology } from "@/components/report/Methodology";
import { ShareBar } from "@/components/report/ShareBar";
import { formatUsd } from "@/lib/format";
import { getStoredReport, summarise } from "./data";

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const stored = await getStoredReport(id);
  if (!stored) return { title: "Report not found", robots: { index: false } };
  const { title, report } = summarise(stored);
  const description = `Today ${formatUsd(report.totals.currentMonthly)}/month at list prices. A line-by-line LLM cost report from Rightsize: cheaper models that meet the same quality bar, caching, batch and routing.`;
  return {
    title,
    description,
    // Reports are public to anyone with the link, but not meant for search engines.
    robots: { index: false, follow: true },
    openGraph: { title, description, type: "article", url: `/r/${id}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

async function ReportContent({ params }: { params: PageProps<"/r/[id]">["params"] }) {
  const { id } = await params;
  const stored = await getStoredReport(id);
  if (!stored) notFound();
  const { report, shareText, models } = summarise(stored);
  const lines = report.lines.length;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-ink-2">
          LLM cost report · {lines} {lines === 1 ? "workload" : "workloads"} · created {dateFormat.format(new Date(stored.createdAt))} · prices
          checked {LATEST_PRICE_CHECK}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
          {report.band === "efficient" ? "This LLM setup is already efficient" : `${formatUsd(report.totals.monthlySavings)} a month could be saved`}
        </h1>
      </header>

      <HeadlineNumbers report={report} />
      <BandCallout report={report} reportId={stored.id} models={models} />
      <LeverChart report={report} />

      <section aria-labelledby="lines-heading" className="space-y-4">
        <h2 id="lines-heading" className="text-xl font-semibold">
          Line by line
        </h2>
        {report.lines.map((r, i) => (
          <LineCard key={r.line.id} result={r} index={i} />
        ))}
      </section>

      {report.band === "high" && (
        <section aria-labelledby="email-heading" className="rounded-xl border border-line bg-surface p-5">
          <h2 id="email-heading" className="text-lg font-semibold">
            Not ready for a call? Get the report by email
          </h2>
          <div className="mt-3">
            <LeadForm reportId={stored.id} intent="report" submitLabel="Email me this report" doneMessage="Sent." />
          </div>
        </section>
      )}

      <section aria-labelledby="share-heading" className="rounded-xl border border-line bg-surface p-5">
        <h2 id="share-heading" className="text-lg font-semibold">
          Share this report
        </h2>
        <p className="mb-3 mt-1 text-sm text-ink-2">
          The link shows models, volumes and savings. Your email and company are never on it.
        </p>
        <ShareBar path={`/r/${stored.id}`} text={shareText} />
      </section>

      <Methodology />

      <section className="rounded-xl bg-accent-soft p-6 text-center">
        <h2 className="text-xl font-semibold">Is your LLM bill the right size?</h2>
        <p className="mt-1 text-sm text-ink-2">Describe your workload and get your own report in about two minutes. Free, no signup.</p>
        <Link href="/#calculator" className="mt-4 inline-block rounded-md bg-accent px-5 py-2.5 font-semibold text-white no-underline hover:bg-accent-hover">
          Check my LLM bill
        </Link>
      </section>
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <p className="text-sm text-ink-2">Loading report…</p>
      <div className="h-10 w-2/3 rounded bg-surface-2" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 rounded-xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}

export default function ReportPage({ params }: PageProps<"/r/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Suspense fallback={<ReportSkeleton />}>
        <ReportContent params={params} />
      </Suspense>
    </div>
  );
}
