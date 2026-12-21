/**
 * Input limits, in a module with no dependencies so the browser bundle can
 * import them without pulling in zod. The schemas in workload.ts and
 * intake/schema.ts enforce the same values on the server.
 */

export const LIMITS = {
  maxLines: 20,
  maxRequestsPerMonth: 10_000_000_000,
  maxInputTokens: 2_000_000,
  maxOutputTokens: 200_000,
  maxLabelLength: 60,
} as const;

export const MAX_INTAKE_LINES = 10;
export const MAX_INTAKE_CHARS = 2_000;
