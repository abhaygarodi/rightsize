/**
 * Abuse and cost protection for the LLM endpoint:
 *  - per-IP rate limits (per minute and per day),
 *  - a hard daily spend cap, enforced by reserving the worst-case cost of a
 *    call BEFORE making it and settling to the real cost afterwards.
 *
 * Counters live behind UsageStore so the in-memory version (local dev, tests)
 * can be swapped for a shared database store in production, where several
 * server instances must see the same counts.
 */

export interface UsageStore {
  /** Add `amount` to the counter `key` (created at 0, expiring after `ttlSeconds`) and return the new value. */
  add(key: string, amount: number, ttlSeconds: number): Promise<number>;
}

export class MemoryUsageStore implements UsageStore {
  private counters = new Map<string, { value: number; expiresAt: number }>();

  constructor(private now: () => number = Date.now) {}

  async add(key: string, amount: number, ttlSeconds: number): Promise<number> {
    const t = this.now();
    const existing = this.counters.get(key);
    const live = existing && existing.expiresAt > t ? existing : { value: 0, expiresAt: t + ttlSeconds * 1000 };
    live.value += amount;
    this.counters.set(key, live);
    return live.value;
  }
}

export interface GuardLimits {
  perMinute: number;
  perDay: number;
  /** USD per UTC day across all visitors. */
  dailyBudgetUsd: number;
}

/** The brief's hard ceiling: a visitor must never be able to spend more than $5/day on our key. */
export const ABSOLUTE_DAILY_CEILING_USD = 5;

export function limitsFromEnv(env: Record<string, string | undefined> = process.env): GuardLimits {
  const num = (v: string | undefined, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  return {
    perMinute: num(env.INTAKE_LIMIT_PER_MINUTE, 3),
    perDay: num(env.INTAKE_LIMIT_PER_DAY, 20),
    dailyBudgetUsd: Math.min(num(env.INTAKE_DAILY_BUDGET_USD, 1), ABSOLUTE_DAILY_CEILING_USD),
  };
}

const DAY_SECONDS = 86_400;

function utcDay(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export type RateCheck = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export interface RateWindow {
  limit: number;
  seconds: number;
}

/**
 * Fixed-window limits for one subject (a hashed IP) in one scope ("intake",
 * "reports", "leads"). Windows are aligned to the clock, so a day window is a
 * UTC day. Checked in order; the first exceeded window decides the retry time.
 */
export async function limitByWindows(
  store: UsageStore,
  scope: string,
  subject: string,
  windows: readonly RateWindow[],
  nowMs: number = Date.now(),
): Promise<RateCheck> {
  for (const w of windows) {
    const ms = w.seconds * 1000;
    const bucket = Math.floor(nowMs / ms);
    const count = await store.add(`${scope}:${subject}:${w.seconds}s:${bucket}`, 1, w.seconds);
    if (count > w.limit) return { allowed: false, retryAfterSeconds: Math.ceil(((bucket + 1) * ms - nowMs) / 1000) };
  }
  return { allowed: true };
}

export function checkRateLimit(
  store: UsageStore,
  ip: string,
  limits: GuardLimits,
  nowMs: number = Date.now(),
): Promise<RateCheck> {
  return limitByWindows(
    store,
    "intake",
    ip,
    [
      { limit: limits.perMinute, seconds: 60 },
      { limit: limits.perDay, seconds: DAY_SECONDS },
    ],
    nowMs,
  );
}

export interface SpendReservation {
  key: string;
  reservedUsd: number;
}

/** Reserve worst-case spend. Returns null (and reserves nothing) if it would cross the daily budget. */
export async function reserveSpend(
  store: UsageStore,
  worstCaseUsd: number,
  limits: GuardLimits,
  nowMs: number = Date.now(),
): Promise<SpendReservation | null> {
  const key = `intake:spend:${utcDay(nowMs)}`;
  const total = await store.add(key, worstCaseUsd, DAY_SECONDS);
  if (total > limits.dailyBudgetUsd) {
    await store.add(key, -worstCaseUsd, DAY_SECONDS);
    return null;
  }
  return { key, reservedUsd: worstCaseUsd };
}

/** Replace the reservation with the real cost. If the real cost is unknown, keep the reservation. */
export async function settleSpend(store: UsageStore, r: SpendReservation, actualUsd: number | null): Promise<void> {
  if (actualUsd === null) return;
  await store.add(r.key, actualUsd - r.reservedUsd, DAY_SECONDS);
}
