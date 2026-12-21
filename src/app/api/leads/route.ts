import { getModel } from "@/data/models";
import { buildReport } from "@/lib/engine";
import { limitByWindows } from "@/lib/intake/guard";
import { getDb } from "@/lib/server/db";
import { mailerFromEnv, reportEmail } from "@/lib/server/email";
import { leadInputSchema, markEmailSent, saveLead } from "@/lib/server/leads";
import { loadPublicReport } from "@/lib/server/reports";
import { clientIp, hashIp, readJsonBody, siteUrl } from "@/lib/server/request";
import { PostgresUsageStore } from "@/lib/server/usage-store";

/**
 * POST /api/leads  { reportId, email, company?, role?, spendBand?, intent, website? }
 * Saves the lead, then sends one confirmation email with the report link.
 */

const MAX_BODY_BYTES = 4_096;
const WINDOWS = [
  { limit: 5, seconds: 600 },
  { limit: 20, seconds: 86_400 },
];

export async function POST(request: Request) {
  const body = await readJsonBody(request, MAX_BODY_BYTES);
  if (!body.ok) return body.response;

  const parsed = leadInputSchema.safeParse(body.value);
  if (!parsed.success) {
    return Response.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." }, { status: 400 });
  }
  const lead = parsed.data;

  const db = await getDb();
  const ipHash = await hashIp(clientIp(request));
  const rate = await limitByWindows(new PostgresUsageStore(db), "leads", ipHash, WINDOWS);
  if (!rate.allowed) {
    return Response.json(
      { ok: false, message: "Too many sign-ups from your network. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const stored = await loadPublicReport(db, lead.reportId);
  if (!stored) return Response.json({ ok: false, message: "That report no longer exists." }, { status: 404 });

  const { id, isNew } = await saveLead(db, lead, ipHash);

  const mailer = mailerFromEnv();
  let emailSent = false;
  if (mailer && isNew) {
    const report = buildReport(stored.workload.lines);
    const result = await mailer.send(
      reportEmail({
        to: lead.email,
        intent: lead.intent,
        reportUrl: `${siteUrl(request)}/r/${stored.id}`,
        monthlySavings: report.totals.monthlySavings,
        currentMonthly: report.totals.currentMonthly,
        efficient: report.band === "efficient",
        models: [...new Set(stored.workload.lines.map((l) => getModel(l.modelId).name))],
      }),
    );
    if (result.ok) {
      emailSent = true;
      await markEmailSent(db, id);
    } else {
      console.error("lead email failed", { leadId: id, error: result.error });
    }
  }

  return Response.json({ ok: true, emailSent, alreadySignedUp: !isNew });
}
