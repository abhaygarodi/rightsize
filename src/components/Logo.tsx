/** Wordmark: a bar trimmed to size. Decorative; the text carries the name. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight text-ink">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <rect x="2" y="4" width="18" height="4" rx="2" fill="var(--bar-muted)" />
        <rect x="2" y="10" width="12" height="4" rx="2" fill="var(--bar)" />
        <rect x="2" y="16" width="7" height="4" rx="2" fill="var(--bar)" />
      </svg>
      Rightsize
    </span>
  );
}
