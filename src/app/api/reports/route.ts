import { z } from "zod";
import { buildReport } from "@/lib/engine";
import { limitByWindows } from "@/lib/intake/guard";
import { getDb } from "@/lib/server/db";
import { REPORT_SOURCES, saveReport } from "@/lib/server/reports";
import { clientIp, hashIp, readJsonBody } from "@/lib/server/request";
import { PostgresUsageStore } from "@/lib/server/usage-store";
import { workloadSchema } from "@/lib/workload";

/**
 * POST /api/reports  { lines: WorkloadLine[], source: "form" | "intake" }
 * Validates the confirmed workload, saves it and returns the report's public id.
 * The engine runs on the server too, so the stored totals match the page.
 */

const MAX_BODY_BYTES = 32_768;
const bodySchema = workloadSchema.extend({ source: z.enum(REPORT_SOURCES).default("form") });

// Generous for people, tight enough that nobody can fill the database.
const WINDOWS = [
  { limit: 10, seconds: 60 },
  { limit: 100, seconds: 86_400 },
];

/** "Line 2, requestsPerMonth: Too big" for the first problem, so the form can point at it. */
function describeIssue(issue: z.core.$ZodIssue | undefined): string {
  if (!issue) return "Invalid workload.";
  const [, line, field] = issue.path;
  const where = typeof line === "number" ? `Line ${line + 1}${typeof field === "string" ? `, ${field}` : ""}: ` : "";
  return `${where}${issue.message}`;
}

export async function POST(request: Request) {
  const body = await readJsonBody(request, MAX_BODY_BYTES);
  if (!body.ok) return body.response;

  const parsed = bodySchema.safeParse(body.value);
  if (!parsed.success) {
    return Response.json({ ok: false, message: describeIssue(parsed.error.issues[0]) }, { status: 400 });
  }

  const db = await getDb();
  const ipHash = await hashIp(clientIp(request));
  const rate = await limitByWindows(new PostgresUsageStore(db), "reports", ipHash, WINDOWS);
  if (!rate.allowed) {
    return Response.json(
      { ok: false, message: "You've created a lot of reports in a short time. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { source, ...workload } = parsed.data;
  const id = await saveReport(db, workload, buildReport(workload.lines), source);
  return Response.json({ ok: true, id, path: `/r/${id}` }, { status: 201 });
}
