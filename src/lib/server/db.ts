import { neon } from "@neondatabase/serverless";

/**
 * The one database the app talks to, behind a two-method interface:
 *  - production: Neon Postgres over HTTP (DATABASE_URL), which suits
 *    serverless functions that open no long-lived connections;
 *  - local dev and tests: PGlite, real Postgres compiled to WASM and run
 *    in-process, so nobody needs to install a database to try the app.
 * Both run the same SQL.
 */

export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

/** Idempotent, so it is safe to run on every cold start. */
export const SCHEMA: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS reports (
    id text PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    workload jsonb NOT NULL,
    source text NOT NULL,
    current_monthly double precision NOT NULL,
    optimised_monthly double precision NOT NULL,
    monthly_savings double precision NOT NULL,
    band text NOT NULL,
    prices_checked_on text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS leads (
    id bigserial PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    report_id text NOT NULL REFERENCES reports(id),
    email text NOT NULL,
    company text,
    role text,
    spend_band text,
    intent text NOT NULL,
    ip_hash text NOT NULL,
    email_sent boolean NOT NULL DEFAULT false,
    UNIQUE (report_id, email, intent)
  )`,
  `CREATE TABLE IF NOT EXISTS usage_counters (
    key text PRIMARY KEY,
    value double precision NOT NULL,
    expires_at timestamptz NOT NULL
  )`,
];

export async function migrate(db: Db): Promise<void> {
  for (const statement of SCHEMA) await db.query(statement);
}

function neonDb(url: string): Db {
  const sql = neon(url);
  return {
    query: async <T>(text: string, params: unknown[] = []) => (await sql.query(text, params)) as T[],
  };
}

/** PGlite at a folder, or in memory with "memory://". Loaded lazily so production never ships it. */
export async function pgliteDb(dataDir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (!dataDir.startsWith("memory://")) {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(dataDir, { recursive: true });
  }
  const pg = new PGlite(dataDir);
  return {
    query: async <T>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows,
  };
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (!url && process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Reports and leads need a Postgres database in production.");
  }
  const db = url ? neonDb(url) : await pgliteDb(process.env.PGLITE_DIR || ".data/pglite");
  await migrate(db);
  return db;
}

// Kept on globalThis so dev hot reloads reuse one PGlite instance per data folder.
const globalForDb = globalThis as typeof globalThis & { __rightsizeDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.__rightsizeDb ??= open().catch((err: unknown) => {
    globalForDb.__rightsizeDb = undefined;
    throw err;
  });
  return globalForDb.__rightsizeDb;
}

/** A fresh, migrated in-memory database for tests. */
export async function createTestDb(): Promise<Db> {
  const db = await pgliteDb("memory://");
  await migrate(db);
  return db;
}
