"use client";

import { useId, useState } from "react";
import { ROLE_LABELS, ROLES, SPEND_BAND_LABELS, SPEND_BANDS, type LeadIntent } from "@/lib/domain";

interface Props {
  reportId: string;
  intent: LeadIntent;
  submitLabel: string;
  /** Ask for company, role and spend band too (all optional). */
  withDetails?: boolean;
  doneMessage: string;
  tone?: "light" | "dark";
}

type State = { kind: "idle" | "saving" } | { kind: "done"; emailSent: boolean } | { kind: "error"; message: string };

export function LeadForm({ reportId, intent, submitLabel, withDetails = false, doneMessage, tone = "light" }: Props) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const uid = useId();
  const dark = tone === "dark";
  const labelClass = `text-sm font-medium ${dark ? "text-white" : "text-ink"}`;
  const inputClass = "w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink sm:text-sm";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (k: string) => {
      const v = data.get(k);
      return typeof v === "string" && v.trim() ? v.trim() : undefined;
    };
    setState({ kind: "saving" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          intent,
          email: value("email") ?? "",
          company: value("company"),
          role: value("role"),
          spendBand: value("spendBand"),
          website: (data.get("website") as string | null) ?? "",
        }),
      });
      const body = (await res.json()) as { ok: true; emailSent: boolean } | { ok: false; message: string };
      setState(body.ok ? { kind: "done", emailSent: body.emailSent } : { kind: "error", message: body.message });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Try again in a moment." });
    }
  }

  if (state.kind === "done") {
    return (
      <p role="status" className={`rounded-md px-3 py-2 text-sm ${dark ? "bg-white/10 text-white" : "bg-good-soft text-good"}`}>
        {doneMessage}{" "}
        {state.emailSent ? "Check your inbox." : "We couldn't send the email just now, so bookmark this page to keep the report."}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className={`grid gap-3 ${withDetails ? "sm:grid-cols-2" : "sm:grid-cols-[1fr_auto]"} sm:items-end`}>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-email`} className={labelClass}>
            Work email
          </label>
          <input id={`${uid}-email`} name="email" type="email" required autoComplete="email" maxLength={254} className={inputClass} />
        </div>
        {withDetails && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${uid}-company`} className={labelClass}>
                Company <span className="font-normal opacity-80">(optional)</span>
              </label>
              <input id={`${uid}-company`} name="company" type="text" autoComplete="organization" maxLength={100} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${uid}-role`} className={labelClass}>
                Role <span className="font-normal opacity-80">(optional)</span>
              </label>
              <select id={`${uid}-role`} name="role" defaultValue="" className={inputClass}>
                <option value="">Prefer not to say</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${uid}-spend`} className={labelClass}>
                Monthly LLM spend <span className="font-normal opacity-80">(optional)</span>
              </label>
              <select id={`${uid}-spend`} name="spendBand" defaultValue="" className={inputClass}>
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {SPEND_BAND_LABELS[b]}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {/* Honeypot: invisible to people and screen readers; bots that fill every field get rejected. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`${uid}-website`}>Website</label>
          <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        {!withDetails && (
          <button
            type="submit"
            disabled={state.kind === "saving"}
            className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {state.kind === "saving" ? "Sending…" : submitLabel}
          </button>
        )}
      </div>
      {withDetails && (
        <button
          type="submit"
          disabled={state.kind === "saving"}
          className={`rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${dark ? "bg-white text-[#0f2847] hover:bg-white/90" : "bg-accent text-white hover:bg-accent-hover"}`}
        >
          {state.kind === "saving" ? "Sending…" : submitLabel}
        </button>
      )}
      <div aria-live="polite">
        {state.kind === "error" && (
          <p className={`text-sm ${dark ? "text-white" : "text-bad"}`}>{state.message}</p>
        )}
      </div>
      <p className={`text-xs ${dark ? "text-white/75" : "text-ink-2"}`}>
        Used only for this. Your email and company never appear on the shared report.
      </p>
    </form>
  );
}
