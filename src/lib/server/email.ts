import type { LeadIntent } from "@/lib/domain";
import { formatUsd } from "@/lib/format";

/**
 * Transactional email through Resend's HTTP API (free tier: 3,000 emails a
 * month). Without RESEND_API_KEY the app still saves the lead and shows the
 * report link on screen; it just doesn't send mail.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(message: EmailMessage): Promise<{ ok: true; id: string } | { ok: false; error: string }>;
}

const SEND_TIMEOUT_MS = 8_000;

export function resendMailer(apiKey: string, from: string, fetchFn: typeof fetch = fetch): Mailer {
  return {
    async send(message) {
      try {
        const res = await fetchFn("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
          signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
        });
        const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
        if (!res.ok || !body.id) return { ok: false, error: body.message ?? `Resend returned ${res.status}` };
        return { ok: true, id: body.id };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Email request failed" };
      }
    },
  };
}

export function mailerFromEnv(env: Record<string, string | undefined> = process.env): Mailer | null {
  if (!env.RESEND_API_KEY) return null;
  return resendMailer(env.RESEND_API_KEY, env.EMAIL_FROM || "Rightsize <onboarding@resend.dev>");
}

export interface ReportEmailInput {
  to: string;
  intent: LeadIntent;
  reportUrl: string;
  monthlySavings: number;
  currentMonthly: number;
  /** "efficient" reports get no savings headline: we don't invent savings. */
  efficient: boolean;
  models: string[];
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function reportEmail(input: ReportEmailInput): EmailMessage {
  const savings = `${formatUsd(input.monthlySavings)}/month (${formatUsd(input.monthlySavings * 12)}/year)`;
  const stack = input.models.join(", ");

  const content: Record<LeadIntent, { subject: string; lines: string[] }> = {
    report: {
      subject: input.efficient ? "Your Rightsize report: your LLM setup is already efficient" : `Your Rightsize report: save ${formatUsd(input.monthlySavings)}/month`,
      lines: input.efficient
        ? [`Your LLM bill is about ${formatUsd(input.currentMonthly)}/month, and we found no meaningful savings. That's a good result.`]
        : [`Your LLM bill is about ${formatUsd(input.currentMonthly)}/month. The report shows how to save ${savings}, line by line.`],
    },
    call: {
      subject: "Meterline will be in touch about your LLM bill",
      lines: [
        `Thanks for asking. A Meterline engineer will reply to this address within one working day to find a time for a 20-minute call.`,
        `Your report found ${savings} in savings you can make yourself; on the call we'll go through committed capacity and routing on top of that.`,
      ],
    },
    price_alert: {
      subject: "You'll hear from us when prices drop for your stack",
      lines: [
        `We'll re-run your report when providers change prices for ${stack} and email you only if your savings change.`,
      ],
    },
  };

  const { subject, lines } = content[input.intent];
  const footer = "You're getting this because you entered your email on Rightsize. Reply to this email and we'll delete your details.";
  const text = [...lines, "", `Your report: ${input.reportUrl}`, "", footer].join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#191919;max-width:560px">
${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("\n")}
<p><a href="${escapeHtml(input.reportUrl)}" style="display:inline-block;background:#2370cd;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Open your report</a></p>
<p style="color:#666;font-size:13px">${escapeHtml(footer)}</p>
</div>`;
  return { to: input.to, subject, text, html };
}
