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

export async function checkRateLimit(
  store: UsageStore,
  ip: string,
  limits: GuardLimits,
  nowMs: number = Date.now(),
): Promise<RateCheck> {
  const minute = Math.floor(nowMs / 60_000);
  const perMinute = await store.add(`intake:ip:${ip}:min:${minute}`, 1, 60);
  if (perMinute > limits.perMinute) {
    return { allowed: false, retryAfterSeconds: 60 - Math.floor((nowMs % 60_000) / 1000) };
  }
  const perDay = await store.add(`intake:ip:${ip}:day:${utcDay(nowMs)}`, 1, DAY_SECONDS);
  if (perDay > limits.perDay) {
    const secondsLeft = DAY_SECONDS - Math.floor((nowMs % (DAY_SECONDS * 1000)) / 1000);
    return { allowed: false, retryAfterSeconds: secondsLeft };
  }
  return { allowed: true };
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
