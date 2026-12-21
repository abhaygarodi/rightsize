"use client";

import { useState } from "react";
import type { Draft } from "@/lib/intake/normalise";
import { MAX_INTAKE_CHARS } from "@/lib/limits";

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

type IntakeResponse =
  | { ok: true; drafts: Draft[] }
  | { ok: false; reason: string; message: string };

interface Props {
  onDrafts: (drafts: Draft[]) => void;
  onFailure: (message: string) => void;
}

export function IntakeBox({ onDrafts, onFailure }: Props) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(20_000),
      });
      const data = (await res.json()) as IntakeResponse;
      if (data.ok) onDrafts(data.drafts);
      else onFailure(data.message);
    } catch {
      onFailure("The automatic reader isn't responding. Fill in the form below instead; it takes about a minute.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="intake-heading">
      <h2 id="intake-heading" className="text-lg font-semibold text-ink">
        Describe it in your own words
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        We&apos;ll turn it into the form below for you to check. Nothing is calculated until you confirm the numbers.
      </p>
      <label htmlFor="intake-text" className="sr-only">
        Describe your LLM workload
      </label>
      <textarea
        id="intake-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_INTAKE_CHARS}
        rows={4}
        placeholder={`e.g. "${EXAMPLE}"`}
        aria-describedby="intake-help"
        className="mt-3 w-full resize-y rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink sm:text-sm"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p id="intake-help" className="text-xs text-ink-2">
          {text.length.toLocaleString("en-US")} / {MAX_INTAKE_CHARS.toLocaleString("en-US")} characters. Read by Google Gemini
          (free tier, which Google may use to improve its products), so don&apos;t paste anything confidential.
        </p>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setText(EXAMPLE)} className="text-sm text-link hover:underline">
            Try an example
          </button>
          <button
            type="submit"
            disabled={!text.trim() || loading}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Reading…" : "Fill in the form for me"}
          </button>
        </div>
      </div>
    </form>
  );
}
