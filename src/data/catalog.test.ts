import { describe, expect, it } from "vitest";
import { PROVIDERS, TASK_TYPES } from "@/lib/domain";
import { MODELS } from "./models";
import { tierFor } from "./tiers";

/** Guards against typos in the hand-copied price table. */
describe("pricing catalog", () => {
  it("covers every provider with a flagship and a small current model", () => {
    for (const provider of PROVIDERS) {
      const roles = MODELS.filter((m) => m.provider === provider).map((m) => m.role);
      expect(roles, provider).toContain("flagship");
      expect(roles, provider).toContain("small");
    }
  });

  it("has unique ids, a source URL and a check date for every price", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    for (const m of MODELS) {
      expect(m.pricingUrl, m.id).toMatch(/^https:\/\//);
      expect(m.checkedOn, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (m.cache) expect(m.cache.sourceUrl, m.id).toMatch(/^https:\/\//);
      if (m.deferred) expect(m.deferred.sourceUrl, m.id).toMatch(/^https:\/\//);
    }
  });

  it("keeps discounted rates below list rates", () => {
    for (const m of MODELS) {
      const s = m.standard;
      expect(s.inputPerM, m.id).toBeGreaterThan(0);
      expect(s.outputPerM, m.id).toBeGreaterThan(0);
      if (s.cacheReadPerM !== undefined) expect(s.cacheReadPerM, m.id).toBeLessThan(s.inputPerM);
      if (s.cacheWritePerM !== undefined) expect(s.cacheWritePerM, m.id).toBeGreaterThan(s.inputPerM);
      if (m.deferred) {
        expect(m.deferred.rates.inputPerM, m.id).toBeLessThan(s.inputPerM);
        expect(m.deferred.rates.outputPerM, m.id).toBeLessThan(s.outputPerM);
      }
    }
  });

  it("gives every model a tier decision for every task type", () => {
    for (const m of MODELS) {
      for (const task of TASK_TYPES) {
        expect([1, 2, 3, null], `${m.id} ${task}`).toContain(tierFor(m, task));
      }
    }
  });
});
