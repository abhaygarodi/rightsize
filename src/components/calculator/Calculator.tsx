"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  checkLine,
  draftToForm,
  emptyLine,
  initialFormState,
  newLineId,
  type FormField,
  type FormLine,
  type LineErrors,
  type LineReview,
} from "@/lib/form";
import type { Draft } from "@/lib/intake/normalise";
import { LIMITS } from "@/lib/limits";
import type { WorkloadLine } from "@/lib/workload";
import { IntakeBox } from "./IntakeBox";
import { LineEditor } from "./LineEditor";
import { ProvenanceLegend } from "./ProvenanceTag";
import { useFormState } from "./useFormState";

type Status = { kind: "idle" } | { kind: "info" | "error"; message: string } | { kind: "saving" };

export function Calculator() {
  const [state, update] = useFormState();
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const formHeading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();

  const hasReview = Object.values(state.review).some((r) => Object.keys(r.provenance).length > 0);

  function focusForm(message: Status) {
    setStatus(message);
    formHeading.current?.focus();
  }

  function onDrafts(drafts: Draft[]) {
    const converted = drafts.map(draftToForm);
    update(() => ({
      lines: converted.map((c) => c.line),
      review: Object.fromEntries(converted.map((c) => [c.line.id, c.review])),
      source: "intake",
    }));
    setErrors({});
    const missing = converted.filter((c) => Object.values(c.review.provenance).includes("missing")).length;
    focusForm({
      kind: "info",
      message: `We filled in ${drafts.length} ${drafts.length === 1 ? "line" : "lines"} from your description.${
        missing ? " Some values are missing: fill them in." : ""
      } Check the marked values, then calculate.`,
    });
  }

  function onChange(lineId: string, field: FormField, value: string | boolean) {
    update((s) => {
      const review = s.review[lineId];
      const nextReview: LineReview | undefined = review && {
        ...review,
        provenance: Object.fromEntries(Object.entries(review.provenance).filter(([f]) => f !== field)),
      };
      return {
        ...s,
        lines: s.lines.map((l) => (l.id === lineId ? { ...l, [field]: value } : l)),
        review: nextReview ? { ...s.review, [lineId]: nextReview } : s.review,
      };
    });
    if (errors[lineId]?.[field]) {
      setErrors((e) => ({ ...e, [lineId]: Object.fromEntries(Object.entries(e[lineId]).filter(([f]) => f !== field)) }));
    }
  }

  function addLine(from?: FormLine) {
    update((s) => ({ ...s, lines: [...s.lines, from ? { ...from, id: newLineId(), label: from.label && `${from.label} (copy)` } : emptyLine()] }));
  }

  function removeLine(lineId: string) {
    update((s) => ({
      ...s,
      lines: s.lines.filter((l) => l.id !== lineId),
      review: Object.fromEntries(Object.entries(s.review).filter(([id]) => id !== lineId)),
    }));
  }

  function startOver() {
    update(() => initialFormState());
    setErrors({});
    setStatus({ kind: "idle" });
  }

  async function calculate(e: React.FormEvent) {
    e.preventDefault();
    const checks = state.lines.map((l) => ({ id: l.id, check: checkLine(l) }));
    const failed = checks.filter((c) => !c.check.ok);
    if (failed.length > 0) {
      const next = Object.fromEntries(failed.map((c) => [c.id, c.check.ok ? {} : c.check.errors]));
      setErrors(next);
      const count = Object.values(next).reduce((n, errs) => n + Object.keys(errs).length, 0);
      setStatus({ kind: "error", message: `${count} ${count === 1 ? "field needs" : "fields need"} fixing before we can calculate.` });
      const first = failed[0];
      if (!first.check.ok) document.getElementById(`${first.id}-${Object.keys(first.check.errors)[0]}`)?.focus();
      return;
    }

    setStatus({ kind: "saving" });
    const lines = checks.map((c) => (c.check as { ok: true; line: WorkloadLine }).line);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines, source: state.source }),
      });
      const data = (await res.json()) as { ok: true; path: string } | { ok: false; message: string };
      if (data.ok) router.push(data.path);
      else setStatus({ kind: "error", message: data.message });
    } catch {
      setStatus({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

  return (
    <div className="space-y-6">
      <IntakeBox onDrafts={onDrafts} onFailure={(message) => focusForm({ kind: "error", message })} />

      <form onSubmit={calculate} noValidate className="space-y-4" aria-labelledby="form-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="form-heading" ref={formHeading} tabIndex={-1} className="text-lg font-semibold text-ink outline-none">
              {hasReview ? "Check what we read" : "Your workload"}
            </h2>
            <p className="text-sm text-ink-2">One line per job, for example a chat assistant and a nightly batch job. Saved in this browser as you type.</p>
          </div>
          <button type="button" onClick={startOver} className="text-sm text-link hover:underline">
            Start over
          </button>
        </div>

        <div aria-live="polite" role="status">
          {(status.kind === "info" || status.kind === "error") && (
            <p
              className={`rounded-md px-3 py-2 text-sm ${status.kind === "error" ? "bg-bad-soft text-bad" : "bg-accent-soft text-link"}`}
            >
              {status.message}
            </p>
          )}
        </div>

        {hasReview && <ProvenanceLegend />}

        {state.lines.map((line, i) => (
          <LineEditor
            key={line.id}
            index={i}
            line={line}
            review={state.review[line.id]}
            errors={errors[line.id] ?? {}}
            canRemove={state.lines.length > 1}
            onChange={(field, value) => onChange(line.id, field, value)}
            onRemove={() => removeLine(line.id)}
            onDuplicate={() => addLine(line)}
          />
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => addLine()}
            disabled={state.lines.length >= LIMITS.maxLines}
            className="rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2 disabled:opacity-50"
          >
            + Add another workload
          </button>
          <button
            type="submit"
            disabled={status.kind === "saving"}
            className="rounded-md bg-accent px-6 py-3 text-base font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {status.kind === "saving" ? "Calculating…" : "Calculate my savings"}
          </button>
        </div>
      </form>
    </div>
  );
}
