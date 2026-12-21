import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/domain";
import { MAX_INTAKE_CHARS, MAX_INTAKE_LINES } from "@/lib/limits";

/**
 * What the LLM is allowed to return. It describes the text in the user's own
 * units ("200k per night", "2 pages"); turning that into monthly requests and
 * tokens is deterministic code in normalise.ts, not the model's job.
 *
 * The zod schema is the contract and is enforced strictly in code. Gemini gets
 * a looser JSON Schema derived from it (shape and small enums only): its
 * constrained decoder rejected the full version with "too many states"
 * because of the 32 long model-id enum values and the numeric bounds.
 */

export { MAX_INTAKE_CHARS, MAX_INTAKE_LINES };

const size = z.object({
  value: z.number().min(1).max(10_000_000),
  unit: z.enum(["tokens", "words", "characters", "pages"]),
});

export const intakeLineSchema = z.object({
  label: z.string().min(1).max(60).describe("2-5 words naming this workload"),
  taskType: z.enum(TASK_TYPES),
  modelMentioned: z
    .string()
    .max(80)
    .nullable()
    .describe("The user's own words for the model, verbatim, or null if not mentioned"),
  // Checked against the catalog in normalise.ts: an unknown id leaves only this field for the user to pick.
  modelId: z.string().max(80).nullable().describe("An id from the model list, or null if no provider is identifiable"),
  volume: z
    .object({
      count: z.number().min(1).max(100_000_000_000),
      period: z.enum(["day", "week", "month", "year"]),
    })
    .nullable()
    .describe("Model calls in the period the text uses"),
  inputSize: size.nullable().describe("Prompt size per call, only if the text gives one"),
  outputSize: size.nullable().describe("Response size per call, only if the text gives one"),
  repeatedPrefix: z.enum(["none", "short", "long"]).nullable(),
  canWait: z.enum(["none", "some", "all"]).nullable(),
  quality: z.enum(QUALITY_REQUIREMENTS).nullable(),
});

export const intakeOutputSchema = z.object({
  lines: z.array(intakeLineSchema).max(MAX_INTAKE_LINES),
  notWorkload: z.boolean().describe("true if the text does not describe LLM API usage at all"),
});

export type IntakeLine = z.infer<typeof intakeLineSchema>;
export type IntakeOutput = z.infer<typeof intakeOutputSchema>;

/** Keywords that make Gemini's decoder too large; code enforces them after parsing instead. */
const ENFORCED_IN_CODE = new Set([
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "pattern",
  "format",
]);

function stripConstraints(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(stripConstraints);
  if (node && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node)
        .filter(([k]) => !ENFORCED_IN_CODE.has(k) && k !== "$schema")
        .map(([k, v]) => [k, stripConstraints(v)]),
    );
  }
  return node;
}

/** JSON Schema for Gemini's constrained decoding: the zod schema's shape without its bounds. */
export function intakeJsonSchema(): Record<string, unknown> {
  return stripConstraints(z.toJSONSchema(intakeOutputSchema)) as Record<string, unknown>;
}

export type ParseResult = { ok: true; output: IntakeOutput } | { ok: false; error: string };

/** Parse raw model text. Anything that is not valid JSON matching the schema is rejected whole. */
export function parseIntakeOutput(raw: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Model output was not valid JSON" };
  }
  const result = intakeOutputSchema.safeParse(json);
  if (!result.success) {
    const first = result.error.issues[0];
    return { ok: false, error: `Schema mismatch at ${first?.path.join(".") || "root"}: ${first?.message}` };
  }
  return { ok: true, output: result.data };
}
