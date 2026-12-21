import { z } from "zod";
import { createGeminiModel, DEFAULT_GEMINI_MODEL } from "@/lib/intake/gemini";
import { limitsFromEnv } from "@/lib/intake/guard";
import { runIntake, type IntakeFailure } from "@/lib/intake/service";
import { getDb } from "@/lib/server/db";
import { clientIp, hashIp } from "@/lib/server/request";
import { PostgresUsageStore } from "@/lib/server/usage-store";

/**
 * POST /api/intake  { text: string }
 * Turns a plain-English description into draft workload lines for review.
 * The API key stays on the server; the browser never sees it.
 */

const MAX_BODY_BYTES = 8_192;
const bodySchema = z.object({ text: z.string() });

const STATUS: Record<IntakeFailure, number> = {
  empty: 400,
  too_long: 413,
  ai_unavailable: 503,
  rate_limited: 429,
  daily_cap: 503,
  timeout: 504,
  provider_error: 502,
  invalid_output: 502,
  not_workload: 422,
};

export async function POST(request: Request) {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return Response.json({ ok: false, reason: "too_long", message: "Request too large." }, { status: 413 });
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return Response.json({ ok: false, reason: "too_long", message: "Request too large." }, { status: 413 });
  }
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(JSON.parse(raw));
  } catch {
    return Response.json({ ok: false, reason: "empty", message: "Send JSON: { \"text\": \"...\" }" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const aiEnabled = process.env.INTAKE_AI_ENABLED !== "false";
  const model = apiKey && aiEnabled ? createGeminiModel(apiKey, process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL) : null;

  // Counters live in Postgres so the per-IP limits and the daily spend cap hold across server instances.
  const result = await runIntake(body.text, {
    model,
    store: new PostgresUsageStore(await getDb()),
    limits: limitsFromEnv(),
    ip: await hashIp(clientIp(request)),
  });

  if (result.ok) return Response.json(result);
  const headers = result.retryAfterSeconds ? { "Retry-After": String(result.retryAfterSeconds) } : undefined;
  return Response.json(result, { status: STATUS[result.reason], headers });
}
