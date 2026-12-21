# Architecture

Rightsize is one Next.js app: two pages, three API routes, an Open Graph image route and a Postgres database. The only LLM call is the plain-English intake. Everything that produces a number is deterministic TypeScript.

## System diagram

```mermaid
flowchart LR
    subgraph Browser
        H["/ landing + calculator<br/>(client component, form saved in localStorage)"]
        R["/r/[id] report<br/>(server-rendered, cached as full HTML)"]
    end

    subgraph Vercel["Next.js on Vercel"]
        I["POST /api/intake"]
        P["POST /api/reports"]
        L["POST /api/leads"]
        RP["report page render<br/>cost engine runs here"]
        OG["/r/[id]/opengraph-image"]
    end

    G[("Google Gemini<br/>3.5 Flash-Lite")]
    DB[("Postgres (Neon)<br/>reports · leads · usage_counters")]
    E[("Resend")]
    X["X / LinkedIn / Slack crawlers"]

    H -- "description" --> I
    I -- "rate limit + spend reservation" --> DB
    I -- "prompt + JSON schema" --> G
    I -- "validated draft lines" --> H
    H -- "reviewed workload" --> P
    P -- "workload JSON + totals" --> DB
    H -- "redirect" --> R
    R --> RP
    RP -- "load workload by id" --> DB
    R -- "email (+ optional company, role, spend band)" --> L
    L -- "lead row" --> DB
    L -- "report link" --> E
    X --> OG
    OG -- "load workload by id" --> DB
```

## Data flow: from plain English to a report

1. **Description.** The visitor types up to 2,000 characters. The browser posts it to `/api/intake`.
2. **Guards, before any spend.** The route rejects bodies over 8 KB and text over 2,000 characters. It checks the per-IP limits (3 a minute, 20 a day), keyed by a salted hash of the IP. Then it reserves the worst-case cost of the call against the daily budget. A request that fails a guard gets a clear message pointing to the form, and Gemini is never called.
3. **One LLM call.** Gemini 3.5 Flash-Lite gets the system prompt from [PROMPTS.md](PROMPTS.md), the visitor's text inside `<workload>` tags, and a JSON schema. It reports what the text *says*: the volume and its period ("200k per night"), model mentions, sizes in pages or words, hints like "long system prompt" or "nightly". It does no arithmetic.
4. **Validation.** The reply is parsed with a strict zod schema: types, enums, ranges, at most 10 lines. Anything that isn't valid JSON for that schema falls back to the form with a message. Gemini's decoder rejects bounds in the schema, so it gets a "wire" copy without them, and zod still enforces them.
5. **Normalisation in code** (`src/lib/intake/normalise.ts`).
   - Periods become monthly volumes, pages and words become tokens, and hints become cache and batch shares. Gaps get documented defaults per task type.
   - Every field is marked *from your text*, *converted*, *assumed* or *missing*. A model name we have no price for becomes *missing* instead of failing the whole reading.
6. **Review.** The draft fills the form. Inferred values carry their mark, and nothing is costed until the visitor presses Calculate. The form saves to `localStorage` on every keystroke, so a reload keeps it.
7. **Save.** `/api/reports` validates the workload with the same zod schema the engine uses (unknown models, shares outside 0–1, more than 20 lines are rejected). It stores the workload and its totals under a random 10-character id.
8. **Report.** `/r/[id]` loads the workload and runs the cost engine (`src/lib/engine`). The engine applies each lever in turn: downgrade, routing, caching, batch/off-peak, then Meterline's 20% shown separately. Each lever is priced on what is left after the one before, and kept only if it lowers the bill. The first render is cached as complete HTML.
9. **Lead and share.**
   - **Lead form:** posts to `/api/leads`, which stores the lead in its own table and sends one Resend email with the report link.
   - **Share link:** shows models, volumes and savings only. Crawlers get Open Graph and X card tags and a generated 1200×630 image with the savings figure.

With `INTAKE_AI_ENABLED=false` or no key, step 1 returns "automatic reading is switched off" and the visitor starts at step 6.

## Why this stack

- **Next.js 16 (App Router) + React 19.**
  - The share page is the growth loop. It needs server-rendered meta tags for link previews and a dynamic image, and both come with the framework (`generateMetadata`, `next/og`).
  - Pages, API routes and image generation deploy as one unit on Vercel's free tier.
  - A Vite SPA would need a separate server for previews. SvelteKit would ship less JavaScript, but I know React's model better, and the week's risk was in the product, not the framework.
- **TypeScript + zod.** One schema per concept, shared by the form, the LLM validator, the API and the engine. The type and the runtime check can't disagree.
- **Tailwind CSS 4, no component library.** Small CSS, full control over the look of the page people screenshot. The only charts are CSS bars, so no chart library ships to the client.
- **Postgres (Neon) with PGlite locally.**
  - Neon's HTTP driver works from serverless functions without a connection pool.
  - PGlite is Postgres compiled to WebAssembly. It runs the same SQL in development and in the tests, with no Docker, so storage and rate-limit code is tested against real Postgres semantics.
- **Gemini 3.5 Flash-Lite on the free tier.**
  - The cheapest model that read all 8 live test cases correctly.
  - It supports schema-constrained JSON output.
  - The trade-off is privacy: Google may use free-tier prompts, which the intake box says next to the button.
- **Resend.** One HTTP call, a free tier, no SDK needed.

## Keeping LLM cost and latency bounded

| Bound | Value | Where |
| --- | --- | --- |
| Input | 2,000 characters, 8 KB body | `src/lib/limits.ts`, `src/app/api/intake/route.ts` |
| Output | 2,048 tokens, thinking set to minimal | `src/lib/intake/service.ts`, `gemini.ts` |
| Per visitor | 3 calls a minute, 20 a day per IP | `src/lib/intake/guard.ts` |
| Whole app | $1 a day by default; code caps the setting at $5 | `INTAKE_DAILY_BUDGET_USD`, `ABSOLUTE_DAILY_CEILING_USD` |
| Latency | 12 s hard timeout, including at most one retry on a 5xx | `src/lib/intake/service.ts`, `gemini.ts` |

**How the cap holds.**
- **Worst case first.** Before each call, the route reserves the call's worst-case cost in a shared Postgres counter, at paid-tier prices. That estimate assumes the prompt at 2 characters per token, the visitor's text at 1 character per token, and the full output allowance: about **$0.0065**.
- **Over the cap, no call.** If the reservation would cross the budget, it is undone and no call is made.
- **Then the real cost.** After the call, the reservation is replaced by the cost of the tokens Gemini actually reports. A failed call keeps its reservation, because it may still have been billed.
- **Result.** At most about 150 calls a day under the default budget and about 770 at the $5 ceiling. On the free tier the real spend is $0; pricing the cap at paid rates means moving to a paid key keeps the same bound.

**When the cap is hit.**
- `/api/intake` answers 503 with "The automatic reader has hit today's usage limit. Fill in the form below instead".
- The form, the report pages, lead capture and sharing keep working.
- The counter is a UTC-day bucket, so intake reopens at midnight UTC.

**Other endpoints** have their own per-IP limits, stored in the same `usage_counters` table so every serverless instance sees the same count:

| Endpoint | Limits | Size cap |
| --- | --- | --- |
| `/api/reports` | 10 a minute, 100 a day | 32 KB, 20 lines |
| `/api/leads` | 5 per 10 minutes, 20 a day | 4 KB, honeypot field |

A lead is stored once per report, email and intent, and only a new lead triggers an email, so the form can't be used to spam an address.

## Privacy by construction

- The public report reads only the `reports` table. Email, company, role and spend band live in `leads`, which no public page queries. A test checks this.
- IP addresses are never stored. Rate-limit keys and leads keep only the first 12 bytes of a salted SHA-256 of the IP.
- The intake text is not stored; only the reviewed workload is.

## What I'd change for 10,000 reports a day

10,000 reports a day is about 0.12 a second on average, maybe 2 a second at peak. Request volume is not the problem. Five things are:

1. **LLM spend and the free tier.**
   - **Today's bound is too low.** If half of visitors use the intake, that is about 5,000 calls a day. At roughly $0.001 per call (about 1,250 input and 300 output tokens at Flash-Lite's paid rates), that's about $5–6 a day: over today's ceiling and beyond what a free tier is meant for.
   - **Changes:** move to a paid key with billing alerts, and raise the cap on purpose. Cache readings by a hash of the normalised text, because launch traffic repeats the example. Keep the system prompt byte-stable so the provider's automatic prompt caching applies.
2. **Open Graph images.**
   - **The problem:** they are rendered on every crawler fetch. One viral report could mean thousands of renders.
   - **The change:** a report never changes, so cache the image like the page: `use cache` or a long, immutable `Cache-Control`.
3. **Email off the request path.**
   - **The problem:** the lead route waits up to 8 s for Resend.
   - **The change:** send with `after()` or a queue so a slow provider doesn't slow the form. Add a verified sending domain and a paid Resend plan.
4. **Storage growth.**
   - **The rate:** a report row is about 1 KB (the brief's two-line example is 550 bytes of workload JSON plus totals), so 10,000 a day adds about 300 MB a month. That outgrows a free database tier within weeks.
   - **The change:** move to a paid plan, add an index on `created_at`, and set a retention policy for reports nobody has opened in a year.
5. **Abuse and visibility.**
   - **Bot protection:** add Cloudflare Turnstile to the intake once bots appear; the per-IP limits don't stop a botnet.
   - **Logging and alerts:** add structured logs, an alert when the spend cap is hit, error tracking, and a dashboard of the funnel in [METRICS.md](METRICS.md).

What I would not change: the engine takes about 0.1 ms per line, and report pages are served from cache after their first render, so neither needs work at this scale.
