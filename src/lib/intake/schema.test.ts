import { describe, expect, it } from "vitest";
import { BRIEF_EXAMPLE_OUTPUT } from "./fixtures";
import { intakeJsonSchema, parseIntakeOutput } from "./schema";

const json = (v: unknown) => JSON.stringify(v);
const withLine = (patch: Record<string, unknown>) =>
  json({ ...BRIEF_EXAMPLE_OUTPUT, lines: [{ ...BRIEF_EXAMPLE_OUTPUT.lines[0], ...patch }] });

describe("LLM output validation", () => {
  it("accepts a well-formed reading of the brief's example", () => {
    const r = parseIntakeOutput(json(BRIEF_EXAMPLE_OUTPUT));
    expect(r.ok).toBe(true);
  });

  it("rejects output that is not JSON (e.g. prose or a markdown fence)", () => {
    expect(parseIntakeOutput("Sure! Here is the JSON: {").ok).toBe(false);
    expect(parseIntakeOutput("```json\n{}\n```").ok).toBe(false);
  });


  it("rejects impossible numbers, unknown enums and missing fields", () => {
    expect(parseIntakeOutput(withLine({ volume: { count: -5, period: "month" } })).ok).toBe(false);
    expect(parseIntakeOutput(withLine({ volume: { count: 10, period: "fortnight" } })).ok).toBe(false);
    expect(parseIntakeOutput(withLine({ taskType: "translation" })).ok).toBe(false);
    const { quality: _omit, ...missing } = BRIEF_EXAMPLE_OUTPUT.lines[0];
    void _omit;
    expect(parseIntakeOutput(json({ notWorkload: false, lines: [missing] })).ok).toBe(false);
  });

  it("rejects more lines than the review screen allows", () => {
    const lines = Array.from({ length: 11 }, () => BRIEF_EXAMPLE_OUTPUT.lines[0]);
    expect(parseIntakeOutput(json({ notWorkload: false, lines })).ok).toBe(false);
  });

  it("sends Gemini the schema's shape without the bounds its decoder cannot serve", () => {
    const text = JSON.stringify(intakeJsonSchema());
    expect(text).toContain('"notWorkload"');
    expect(text).toContain('"period"');
    for (const keyword of ["minimum", "maximum", "maxLength", "maxItems", "$schema"]) {
      expect(text).not.toContain(`"${keyword}"`);
    }
    // ...while code still enforces them on the response.
    expect(parseIntakeOutput(withLine({ volume: { count: 0, period: "month" } })).ok).toBe(false);
  });
});
