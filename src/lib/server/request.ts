/** Small helpers shared by the API routes. */

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * Rate limits and lead rows key on a salted hash of the IP, never the IP
 * itself: enough to count requests, not enough to identify anyone.
 */
export async function hashIp(ip: string, salt: string = process.env.IP_HASH_SALT ?? "rightsize"): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

export type JsonBody = { ok: true; value: unknown } | { ok: false; response: Response };

/** Reads a JSON body, refusing anything over `maxBytes` before parsing it. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<JsonBody> {
  const tooLarge = () => ({
    ok: false as const,
    response: Response.json({ ok: false, message: "Request too large." }, { status: 413 }),
  });
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return tooLarge();
  const raw = await request.text();
  if (raw.length > maxBytes) return tooLarge();
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false, response: Response.json({ ok: false, message: "Send a JSON body." }, { status: 400 }) };
  }
}

/** Absolute site URL for links in emails and share buttons. */
export function siteUrl(request?: Request): string {
  const configured = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (configured) return configured.replace(/\/$/, "");
  if (request) return new URL(request.url).origin;
  return "http://localhost:3000";
}
