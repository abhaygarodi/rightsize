import type { Provenance } from "@/lib/intake/normalise";

const STYLES: Record<Provenance, { label: string; className: string; title: string }> = {
  stated: {
    label: "From your text",
    className: "border-line bg-surface-2 text-ink-2",
    title: "Taken directly from your description.",
  },
  converted: {
    label: "Converted",
    className: "border-transparent bg-accent-soft text-link",
    title: "Worked out from your description, for example per day to per month. Check it.",
  },
  assumed: {
    label: "Assumed: check",
    className: "border-transparent bg-warn-soft text-warn",
    title: "Your description didn't say, so this is a typical value for the task. Check it.",
  },
  missing: {
    label: "Missing: fill in",
    className: "border-transparent bg-bad-soft text-bad",
    title: "Your description didn't say. Fill this in to calculate.",
  },
};

/** Marks a value the plain-English intake filled in. Text, not colour alone, carries the meaning. */
export function ProvenanceTag({ value }: { value: Provenance | undefined }) {
  if (!value) return null;
  const s = STYLES[value];
  return (
    <span title={s.title} className={`ml-2 inline-block rounded border px-1.5 py-px text-[11px] font-medium leading-4 ${s.className}`}>
      {s.label}
    </span>
  );
}

export function ProvenanceLegend() {
  return (
    <p className="flex flex-wrap items-center gap-x-1 gap-y-2 text-sm text-ink-2">
      <span className="mr-1">Each value we read is marked:</span>
      {(Object.keys(STYLES) as Provenance[]).map((p) => (
        <ProvenanceTag key={p} value={p} />
      ))}
    </p>
  );
}
