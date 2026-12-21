import { z } from "zod";
import { MODEL_IDS } from "@/data/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/domain";

/**
 * What the LLM is allowed to return. It describes the text in the user's own
 * units ("200k per night", "2 pages"); turning that into monthly requests and
 * tokens is deterministic code in normalise.ts, not the model's job.
 *
 * The same zod schema produces the JSON Schema sent to Gemini (constrained
 * decoding) and validates the response, so the two cannot disagree.
 */

export const MAX_INTAKE_LINES = 10;
export const MAX_INTAKE_CHARS = 2_000;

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
  modelId: z.enum(MODEL_IDS).nullable().describe("Closest catalog model, or null if no provider is identifiable"),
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

/** JSON Schema for Gemini's constrained decoding, generated from the zod schema. */
export function intakeJsonSchema(): Record<string, unknown> {
  const schema = z.toJSONSchema(intakeOutputSchema) as Record<string, unknown>;
  delete schema.$schema;
  return schema;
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
