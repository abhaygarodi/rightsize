"use client";

import type { ReactNode } from "react";
import { findModel, MODELS } from "@/data/models";
import { tierFor } from "@/data/tiers";
import {
  PROVIDER_LABELS,
  PROVIDERS,
  QUALITY_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_LABELS,
  TASK_TYPES,
  TIER_LABELS,
} from "@/lib/domain";
import { parseAmount, type FormField, type FormLine, type LineErrors, type LineReview } from "@/lib/form";
import { formatCompact } from "@/lib/format";
import { ProvenanceTag } from "./ProvenanceTag";

const MODEL_GROUPS = PROVIDERS.map((p) => ({
  provider: p,
  models: MODELS.filter((m) => m.provider === p).sort((a, b) => Number(a.role === "previous") - Number(b.role === "previous")),
}));

const usd = (n: number) => `$${n < 1 ? n.toFixed(3).replace(/0+$/, "") : n.toFixed(2)}`;

interface Props {
  index: number;
  line: FormLine;
  review: LineReview | undefined;
  errors: LineErrors;
  canRemove: boolean;
  onChange: (field: FormField, value: string | boolean) => void;
  onRemove: () => void;
  onDuplicate: () => void;
}

export function LineEditor({ index, line, review, errors, canRemove, onChange, onRemove, onDuplicate }: Props) {
  const id = (field: FormField) => `${line.id}-${field}`;
  const model = findModel(line.modelId);
  const tier = model ? tierFor(model, line.taskType) : null;
  const requests = parseAmount(line.requestsPerMonth);

  const field = (f: FormField, label: string, control: ReactNode, hint?: ReactNode) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={id(f)} className="text-sm font-medium text-ink">
        {label}
        <ProvenanceTag value={review?.provenance[f]} />
      </label>
      {control}
      {errors[f] ? (
        <p id={`${id(f)}-error`} className="text-sm text-bad">
          {errors[f]}
        </p>
      ) : hint ? (
        <p id={`${id(f)}-hint`} className="text-xs text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  );

  const inputClass = (f: FormField) =>
    `w-full rounded-md border bg-surface px-3 py-2 text-base text-ink sm:text-sm ${errors[f] ? "border-bad" : "border-line-strong"}`;
  const describedBy = (f: FormField) => (errors[f] ? `${id(f)}-error` : `${id(f)}-hint`);

  const text = (f: FormField, label: string, hint?: ReactNode, opts: { suffix?: string; inputMode?: "numeric" | "decimal" } = {}) =>
    field(
      f,
      label,
      <div className="relative">
        <input
          id={id(f)}
          type="text"
          inputMode={opts.inputMode ?? "numeric"}
          autoComplete="off"
          value={String(line[f])}
          onChange={(e) => onChange(f, e.target.value)}
          aria-invalid={Boolean(errors[f])}
          aria-describedby={describedBy(f)}
          className={`${inputClass(f)} ${opts.suffix ? "pr-8" : ""}`}
        />
        {opts.suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-2">{opts.suffix}</span>}
      </div>,
      hint,
    );

  return (
    <fieldset className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <legend className="sr-only">Workload line {index + 1}</legend>
      <div className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-ink">
          Line {index + 1}
          {line.label && <span className="font-normal text-ink-2">: {line.label}</span>}
        </h3>
        <div className="flex gap-3 text-sm">
          <button type="button" onClick={onDuplicate} className="text-link hover:underline">
            Duplicate
          </button>
          {canRemove && (
            <button type="button" onClick={onRemove} className="text-bad hover:underline">
              Remove
            </button>
          )}
        </div>
      </div>

      {review && review.notes.length > 0 && (
        <ul className="mb-4 space-y-1 rounded-md bg-surface-2 px-3 py-2 text-sm text-ink-2">
          {review.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {field(
          "label",
          "Name (optional)",
          <input
            id={id("label")}
            type="text"
            maxLength={60}
            value={line.label}
            placeholder="e.g. Support bot"
            onChange={(e) => onChange("label", e.target.value)}
            aria-describedby={describedBy("label")}
            className={inputClass("label")}
          />,
        )}
        {field(
          "modelId",
          "Model it runs on today",
          <select
            id={id("modelId")}
            value={line.modelId}
            onChange={(e) => onChange("modelId", e.target.value)}
            aria-invalid={Boolean(errors.modelId)}
            aria-describedby={describedBy("modelId")}
            className={inputClass("modelId")}
          >
            <option value="">Choose a model…</option>
            {MODEL_GROUPS.map((g) => (
              <optgroup key={g.provider} label={PROVIDER_LABELS[g.provider]}>
                {g.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.role === "previous" ? " (previous generation)" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>,
          model
            ? `${usd(model.standard.inputPerM)} input / ${usd(model.standard.outputPerM)} output per 1M tokens · ${tier ? `${TIER_LABELS[tier]} tier` : "not rated"} for ${TASK_LABELS[line.taskType].toLowerCase()}`
            : `${MODELS.length} current and previous models from ${PROVIDERS.length} providers.`,
        )}

        {field(
          "taskType",
          "Task",
          <select id={id("taskType")} value={line.taskType} onChange={(e) => onChange("taskType", e.target.value)} className={inputClass("taskType")}>
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>,
        )}
        {field(
          "quality",
          "Quality you need",
          <select id={id("quality")} value={line.quality} onChange={(e) => onChange("quality", e.target.value)} className={inputClass("quality")}>
            {QUALITY_REQUIREMENTS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABELS[q]}
              </option>
            ))}
          </select>,
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {text(
          "requestsPerMonth",
          "Requests per month",
          requests !== null && requests >= 1000 ? `= ${formatCompact(requests)} calls a month` : "You can type 40k or 1.2m.",
        )}
        {text("avgInputTokens", "Avg input tokens", "Prompt + context per call. A page ≈ 670 tokens.")}
        {text("avgOutputTokens", "Avg output tokens", "The response per call. A paragraph ≈ 100.")}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {text("cacheablePct", "Repeated prefix", "Share of the input that's identical on every call: system prompt, shared docs.", {
          suffix: "%",
          inputMode: "decimal",
        })}
        {text("batchablePct", "Can wait up to 24 h", "Share of requests that aren't live: nightly jobs, evals, backfills.", {
          suffix: "%",
          inputMode: "decimal",
        })}
      </div>

      {(model?.cache?.optIn || model?.deferred) && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink">
          {model?.cache?.optIn && (
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={line.alreadyCaching} onChange={(e) => onChange("alreadyCaching", e.target.checked)} className="h-4 w-4" />
              We already use prompt caching
            </label>
          )}
          {model?.deferred && (
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={line.alreadyBatching} onChange={(e) => onChange("alreadyBatching", e.target.checked)} className="h-4 w-4" />
              We already use {model.deferred.label === "Batch API" ? "the Batch API" : "off-peak pricing"}
            </label>
          )}
        </div>
      )}
    </fieldset>
  );
}
