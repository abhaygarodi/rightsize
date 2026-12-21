import { cacheLife } from "next/cache";
import { getModel } from "@/data/models";
import { buildReport, type Report } from "@/lib/engine";
import { formatUsd } from "@/lib/format";
import { getDb } from "@/lib/server/db";
import { loadPublicReport, type PublicReport } from "@/lib/server/reports";

/** Valid in shape, never issued: lets the build prerender the route without a database. */
export const PLACEHOLDER_REPORT_ID = "0000000000";

/**
 * A saved report never changes, so its row is cached for as long as the cache
 * allows. The numbers are recomputed from the workload on each render, so a
 * price change in the catalog shows up everywhere at once.
 */
export async function getStoredReport(id: string): Promise<PublicReport | null> {
  "use cache";
  cacheLife("max");
  if (id === PLACEHOLDER_REPORT_ID) return null;
  return loadPublicReport(await getDb(), id);
}

export interface ReportSummary {
  report: Report;
  title: string;
  shareText: string;
  models: string[];
}

export function summarise(stored: PublicReport): ReportSummary {
  const report = buildReport(stored.workload.lines);
  const t = report.totals;
  const efficient = report.band === "efficient";
  return {
    report,
    title: efficient ? "This LLM setup is already efficient" : `${formatUsd(t.monthlySavings)}/month could be saved on this LLM bill`,
    shareText: efficient
      ? "Our LLM setup is already efficient, according to Rightsize. Check yours:"
      : `We could cut our LLM bill by ${formatUsd(t.monthlySavings)}/month, according to Rightsize. Check yours:`,
    models: [...new Set(stored.workload.lines.map((l) => getModel(l.modelId).name))],
  };
}
