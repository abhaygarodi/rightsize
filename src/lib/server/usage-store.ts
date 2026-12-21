import type { UsageStore } from "@/lib/intake/guard";
import type { Db } from "./db";

/**
 * Rate-limit and spend counters in Postgres, so every server instance sees
 * the same counts (an in-memory counter per serverless instance would let a
 * visitor multiply the limits by the number of instances).
 *
 * One atomic upsert per call: a counter whose window has expired restarts
 * from this call's amount.
 */
export class PostgresUsageStore implements UsageStore {
  constructor(private db: Db) {}

  async add(key: string, amount: number, ttlSeconds: number): Promise<number> {
    const rows = await this.db.query<{ value: number }>(
      `INSERT INTO usage_counters (key, value, expires_at)
       VALUES ($1, $2, now() + $3::double precision * interval '1 second')
       ON CONFLICT (key) DO UPDATE SET
         value = CASE WHEN usage_counters.expires_at <= now()
                      THEN EXCLUDED.value ELSE usage_counters.value + EXCLUDED.value END,
         expires_at = CASE WHEN usage_counters.expires_at <= now()
                           THEN EXCLUDED.expires_at ELSE usage_counters.expires_at END
       RETURNING value`,
      [key, amount, ttlSeconds],
    );
    // Expired rows are harmless (they are reset on next use); sweep them now and then.
    if (Math.random() < 0.01) await this.db.query("DELETE FROM usage_counters WHERE expires_at < now() - interval '1 day'");
    return Number(rows[0]?.value ?? amount);
  }
}
