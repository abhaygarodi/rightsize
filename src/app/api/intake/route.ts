import { z } from "zod";
import { createGeminiModel, DEFAULT_GEMINI_MODEL } from "@/lib/intake/gemini";
import { limitsFromEnv, MemoryUsageStore } from "@/lib/intake/guard";
import { runIntake, type IntakeFailure } from "@/lib/intake/service";

/**
 * POST /api/intake  { text: string }
 * Turns a plain-English description into draft workload lines for review.
 * The API key stays on the server; the browser never sees it.
 */

// One store per server instance for now. It moves to the database with lead
// capture, so that limits and the spend cap hold across instances.
const store = new MemoryUsageStore();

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

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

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

  const result = await runIntake(body.text, {
    model,
    store,
    limits: limitsFromEnv(),
    ip: clientIp(request),
  });

  if (result.ok) return Response.json(result);
  const headers = result.retryAfterSeconds ? { "Retry-After": String(result.retryAfterSeconds) } : undefined;
  return Response.json(result, { status: STATUS[result.reason], headers });
}
