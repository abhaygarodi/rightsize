import { LATEST_PRICE_CHECK } from "@/data/models";
import type { Report } from "@/lib/engine";
import { workloadSchema, type Workload } from "@/lib/workload";
import type { Db } from "./db";

/**
 * Saved reports. A report row holds the workload (models, volumes, sizes)
 * and a few totals for analytics, and nothing about the person: email and
 * company live only in `leads`, so the public page cannot leak them.
 *
 * The page recomputes the report from the workload with the current price
 * catalog, so one engine produces every number a visitor sees.
 */

export const REPORT_SOURCES = ["form", "intake"] as const;
export type ReportSource = (typeof REPORT_SOURCES)[number];

const ID_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const REPORT_ID_LENGTH = 10;
const ID_PATTERN = new RegExp(`^[0-9A-Za-z]{${REPORT_ID_LENGTH}}$`);

/** 10 base-62 characters (about 59 bits): unguessable, so a report is only public to people given the link. */
export function newReportId(): string {
  const out: string[] = [];
  while (out.length < REPORT_ID_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      // 248 = 62 * 4: reject the top of the byte range so every character is equally likely.
      if (byte < 248 && out.length < REPORT_ID_LENGTH) out.push(ID_ALPHABET[byte % 62]);
    }
  }
  return out.join("");
}

export function isReportId(id: string): boolean {
  return ID_PATTERN.test(id);
}

export async function saveReport(db: Db, workload: Workload, report: Report, source: ReportSource): Promise<string> {
  const id = newReportId();
  await db.query(
    `INSERT INTO reports (id, workload, source, current_monthly, optimised_monthly, monthly_savings, band, prices_checked_on)
     VALUES ($1, $2::jsonb, $3, $4, $5, $6, $7, $8)`,
    [
      id,
      JSON.stringify(workload),
      source,
      report.totals.currentMonthly,
      report.totals.optimisedMonthly,
      report.totals.monthlySavings,
      report.band,
      LATEST_PRICE_CHECK,
    ],
  );
  return id;
}

/** What anyone with the link may see. */
export interface PublicReport {
  id: string;
  createdAt: string;
  workload: Workload;
}

export async function loadPublicReport(db: Db, id: string): Promise<PublicReport | null> {
  if (!isReportId(id)) return null;
  const rows = await db.query<{ id: string; created_at: string | Date; workload: unknown }>(
    "SELECT id, created_at, workload FROM reports WHERE id = $1",
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  // A model removed from the catalog since the report was saved makes the workload invalid: show "not found"
  // rather than a report built on prices we no longer publish.
  const workload = workloadSchema.safeParse(typeof row.workload === "string" ? JSON.parse(row.workload) : row.workload);
  if (!workload.success) return null;
  return { id: row.id, createdAt: new Date(row.created_at).toISOString(), workload: workload.data };
}

export async function reportExists(db: Db, id: string): Promise<boolean> {
  if (!isReportId(id)) return false;
  const rows = await db.query("SELECT 1 FROM reports WHERE id = $1", [id]);
  return rows.length > 0;
}
