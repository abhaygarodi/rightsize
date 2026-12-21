import { z } from "zod";
import { LEAD_INTENTS, ROLES, SPEND_BANDS } from "@/lib/domain";
import type { Db } from "./db";
import { isReportId } from "./reports";

/**
 * A lead: someone who left an email after seeing their report, to get the
 * link by email, ask Meterline for a call, or hear when prices drop for
 * their stack. Only email is required.
 */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined)
    .optional();

export const leadInputSchema = z.object({
  reportId: z.string().refine(isReportId, "Unknown report."),
  email: z.email("Enter a valid email address.").max(254).toLowerCase(),
  company: optionalText(100),
  role: z.enum(ROLES).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
  intent: z.enum(LEAD_INTENTS),
  /** Honeypot: hidden from people, filled in by naive bots. Must stay empty. */
  website: z.string().max(0, "Bot check failed.").optional(),
});

export type LeadInput = z.infer<typeof leadInputSchema>;

/**
 * Stores the lead once per (report, email, intent); repeating the form just
 * updates the optional fields. Returns whether this is the first time, so
 * the confirmation email is sent once.
 */
export async function saveLead(db: Db, lead: LeadInput, ipHash: string): Promise<{ id: number; isNew: boolean }> {
  const rows = await db.query<{ id: number | string; is_new: boolean }>(
    `INSERT INTO leads (report_id, email, company, role, spend_band, intent, ip_hash)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (report_id, email, intent) DO UPDATE SET
       company = COALESCE(EXCLUDED.company, leads.company),
       role = COALESCE(EXCLUDED.role, leads.role),
       spend_band = COALESCE(EXCLUDED.spend_band, leads.spend_band)
     RETURNING id, (xmax = 0) AS is_new`,
    [lead.reportId, lead.email, lead.company ?? null, lead.role ?? null, lead.spendBand ?? null, lead.intent, ipHash],
  );
  return { id: Number(rows[0].id), isNew: Boolean(rows[0].is_new) };
}

export async function markEmailSent(db: Db, leadId: number): Promise<void> {
  await db.query("UPDATE leads SET email_sent = true WHERE id = $1", [leadId]);
}
