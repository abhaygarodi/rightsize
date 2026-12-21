import { beforeAll, describe, expect, it } from "vitest";
import { buildReport } from "@/lib/engine";
import { makeLine } from "@/lib/engine/test-helpers";
import { limitByWindows } from "@/lib/intake/guard";
import { createTestDb, type Db } from "./db";
import { leadInputSchema, saveLead } from "./leads";
import { isReportId, loadPublicReport, newReportId, saveReport } from "./reports";
import { PostgresUsageStore } from "./usage-store";

// Real Postgres (PGlite, in memory) with the production schema.
let db: Db;
beforeAll(async () => {
  db = await createTestDb();
}, 30_000);

const workload = { lines: [makeLine({ modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000 })] };

describe("reports and leads in Postgres", () => {
  it("saves a report and loads the same workload back by its public id", async () => {
    const id = await saveReport(db, workload, buildReport(workload.lines), "form");
    expect(isReportId(id)).toBe(true);
    const loaded = await loadPublicReport(db, id);
    expect(loaded?.workload).toEqual(workload);
  });

  it("never exposes lead details on the public report", async () => {
    const id = await saveReport(db, workload, buildReport(workload.lines), "intake");
    const lead = leadInputSchema.parse({ reportId: id, email: "Dev@Example.com", company: "Acme", intent: "report" });
    await saveLead(db, lead, "hash");
    const text = JSON.stringify(await loadPublicReport(db, id));
    expect(text).not.toContain("example.com");
    expect(text).not.toContain("Acme");
  });

  it("stores a lead once per report, email and intent", async () => {
    const id = await saveReport(db, workload, buildReport(workload.lines), "form");
    const lead = leadInputSchema.parse({ reportId: id, email: "a@b.co", intent: "call" });
    expect((await saveLead(db, lead, "h")).isNew).toBe(true);
    expect((await saveLead(db, { ...lead, company: "Later Inc" }, "h")).isNew).toBe(false);
    const rows = await db.query<{ company: string }>("SELECT company FROM leads WHERE report_id = $1", [id]);
    expect(rows).toEqual([{ company: "Later Inc" }]);
  });

  it("rejects bad lead input: invalid email, unknown intent, a filled honeypot", () => {
    const base = { reportId: newReportId(), email: "a@b.co", intent: "report" };
    expect(leadInputSchema.safeParse(base).success).toBe(true);
    expect(leadInputSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
    expect(leadInputSchema.safeParse({ ...base, intent: "spam" }).success).toBe(false);
    expect(leadInputSchema.safeParse({ ...base, website: "http://bot.example" }).success).toBe(false);
  });

  it("returns nothing for malformed or unknown report ids", async () => {
    expect(await loadPublicReport(db, "../../etc")).toBeNull();
    expect(await loadPublicReport(db, newReportId())).toBeNull();
  });
});

describe("shared rate-limit counters", () => {
  it("count across calls and block past the limit", async () => {
    const store = new PostgresUsageStore(db);
    const windows = [{ limit: 2, seconds: 60 }];
    const now = Date.UTC(2026, 11, 21, 10, 0, 30);
    expect((await limitByWindows(store, "test", "ip1", windows, now)).allowed).toBe(true);
    expect((await limitByWindows(store, "test", "ip1", windows, now)).allowed).toBe(true);
    const third = await limitByWindows(store, "test", "ip1", windows, now);
    expect(third).toEqual({ allowed: false, retryAfterSeconds: 30 });
    // Another visitor is unaffected.
    expect((await limitByWindows(store, "test", "ip2", windows, now)).allowed).toBe(true);
  });

  it("restart a counter once its window has expired", async () => {
    const store = new PostgresUsageStore(db);
    expect(await store.add("expiring", 5, 0)).toBe(5);
    expect(await store.add("expiring", 1, 0)).toBe(1);
    expect(await store.add("lasting", 5, 60)).toBe(5);
    expect(await store.add("lasting", 1, 60)).toBe(6);
  });
});
