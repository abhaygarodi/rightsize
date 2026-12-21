const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** Whole dollars above $100, cents below, so small bills don't read as $0. */
export function formatUsd(amount: number): string {
  return Math.abs(amount) >= 100 ? usd0.format(amount) : usd2.format(amount);
}

export function formatCompact(n: number): string {
  return compact.format(n);
}

/** Never rounds a partial saving up to "100%" or down to "0%". */
export function formatPercent(share: number): string {
  const pct = share * 100;
  if (pct > 99 && pct < 100) return ">99%";
  if (pct > 0 && pct < 1) return "<1%";
  return `${Math.round(pct)}%`;
}
