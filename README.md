# Rightsize

Rightsize tells an engineering team what its LLM API bill should be. Describe your workload in plain English or line by line, and it shows what you spend today, which cheaper models still meet your quality bar for each task, which pricing levers you're missing (caching, batch, routing), and what that's worth per month and per year. It's for the engineer or founder who picked one model at launch and never went back to check, and it's a lead-generation tool for Meterline, a (fictional) company that sells discounted LLM capacity.

- **Live app:** _deployed URL goes here_
- **Demo video:** _video link goes here_
- **Example report:** _link to a shared report goes here_

## Screenshots

| Describe it, then check what was read | The report |
| --- | --- |
| ![Plain-English intake with each value marked as stated, converted or assumed](docs/screenshots/intake-review.png) | ![Report for the brief's example: $44,109 a month today, $282 optimised](docs/screenshots/report.png) |

| Landing page | Report on a phone | Link preview |
| --- | --- | --- |
| ![Landing page with the headline and calculator](docs/screenshots/home.png) | ![The report at 390 px wide](docs/screenshots/report-mobile.png) | ![Generated Open Graph image with the savings figure](docs/screenshots/share-card.png) |

## What it does

1. **Workload input.** 32 models from 7 providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, plus open-weight models on Groq and Together AI). Several lines per workload. The form survives a reload.
2. **Plain-English intake.** Gemini reads the description into schema-validated JSON. Code converts units and fills gaps, every value is marked *from your text*, *converted*, *assumed* or *missing*, and the visitor reviews it before anything is costed. If the call fails, the manual form takes over.
3. **Deterministic cost engine.** Downgrade, routing, caching, batch/off-peak, then Meterline's 20% shown separately. Each lever is priced on what's left after the one before, so nothing is counted twice. Prices: [PRICING_SOURCES.md](PRICING_SOURCES.md). Quality tiers: [MODEL_TIERS.md](MODEL_TIERS.md).
4. **Results page.** Headline numbers, then each line: today → recommended → saving, with a one-sentence reason, the top three options and their trade-offs, and a chart of what each lever contributes. Over $1,000 a month saved, Meterline is offered prominently. Under $50, the page says the setup is already efficient and offers a price-drop alert instead.
5. **Lead capture.** Email plus optional company, role and spend band, stored in Postgres, with a transactional email through Resend. Per-IP rate limits, input caps and a hard daily LLM spend cap ([ARCHITECTURE.md](ARCHITECTURE.md#keeping-llm-cost-and-latency-bounded)).
6. **Shareable URL.** Each report has a public `/r/<id>` page without email or company, plus Open Graph and X card tags and a generated image with the savings figure.

## Quick start

Requires Node.js 24.

```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY for the plain-English intake
npm run dev                  # http://localhost:3000
```

No database setup is needed locally. Without `DATABASE_URL`, the app uses PGlite (Postgres compiled to WebAssembly) stored in `.data/pglite`, and creates its tables on first use. Without a Gemini key, the intake says it's switched off and the form works as usual.

```bash
npm test                # 65 unit tests, no keys or database needed (see TESTS.md)
npm run lint
npm run typecheck
npm run eval:intake     # live intake check against Gemini (needs GEMINI_API_KEY)
npm run docs            # regenerate PRICING_SOURCES.md, MODEL_TIERS.md and the prompt in PROMPTS.md
```

### Deploy (Vercel, free tiers)

1. **Database.** Create a free Neon project at https://neon.tech and copy its connection string. Tables are created on the first request.
2. **Email.** Create a free Resend account at https://resend.com and an API key. Until you verify a domain, Resend only delivers to your own address and sends from `onboarding@resend.dev`.
3. **Intake key.** Create a Gemini API key at https://aistudio.google.com/apikey, for this deployment only.
4. **Import.** Import the GitHub repo at https://vercel.com/new. The framework is detected automatically.
5. **Variables.** Add the environment variables below, then deploy. `VERCEL_PROJECT_PRODUCTION_URL` is set by Vercel and used for absolute links, so `SITE_URL` is only needed for a custom domain.

## Environment variables

Everything is optional locally. In production, `DATABASE_URL` is required: on Vercel without it, saving a report fails with a clear error instead of writing to a disk that disappears.

| Variable | Default | What |
| --- | --- | --- |
| `GEMINI_API_KEY` | (none) | Key for the plain-English intake. Without it, the form still works. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Model used for intake |
| `INTAKE_AI_ENABLED` | `true` | `false` switches the AI intake off without removing the key |
| `INTAKE_LIMIT_PER_MINUTE` / `INTAKE_LIMIT_PER_DAY` | 3 / 20 | Per-IP limits on the intake endpoint |
| `INTAKE_DAILY_BUDGET_USD` | 1 | Daily LLM spend cap at paid-tier prices. Code never allows more than 5. |
| `DATABASE_URL` | (none) | Postgres connection string (Neon). Empty locally means PGlite. |
| `PGLITE_DIR` | `.data/pglite` | Where PGlite keeps its files locally |
| `RESEND_API_KEY` | (none) | Transactional email. Without it, leads are saved and the email is skipped. |
| `EMAIL_FROM` | `Rightsize <onboarding@resend.dev>` | Sender address. Needs a domain verified in Resend. |
| `SITE_URL` | Vercel's production URL, else `http://localhost:3000` | Absolute URL for emails and link previews |
| `IP_HASH_SALT` | `rightsize` | Salt for hashing IPs before they're used as rate-limit keys. Set your own in production. |

## Decisions

1. **The LLM reads; code does every calculation.**
   - The intake prompt asks Gemini only for what the text says: "200k per night", "3 pages", "GPT-4-class". It never asks for monthly volumes or token counts. Unit conversion, defaults and the whole cost engine are tested TypeScript.
   - **Gave up:** some convenience, since the model can't estimate a missing volume for you.
   - **Got:** every number on the report can be traced and tested. The review screen can honestly say which values came from your text and which were assumed.
2. **Automatic caching counts as today's cost, not as a saving.**
   - OpenAI, Gemini, DeepSeek and others cache repeated prefixes without being asked. The engine includes that in what you already pay, and only claims caching savings where you'd have to turn it on.
   - Opt-in caching is priced on the model you'd move to, after the downgrade. It's kept only if the write premium pays for itself at your volume.
   - **Cost:** smaller headline savings than a naive tool would show. **Why:** an engineer who checks the math agrees with it.
3. **Quality tiers come from public boards, with fixed cut-offs and conservative gaps.**
   - Each model gets a tier per task from a named benchmark: Arena, Artificial Analysis, FACTS Grounding or ExtractBench, with fixed thresholds against the best catalog model. Provider positioning or a single "intelligence" score doesn't count.
   - A model with no evidence for a task is not recommended for it. Cells without a direct score are marked as judgment calls in MODEL_TIERS.md.
   - **Cost:** some cheap models that are probably fine never get recommended. **Why:** one bad recommendation costs more trust than a missed saving.
4. **Store the workload, not the result, and cache the rendered page.**
   - A report row holds the reviewed workload. The page recomputes the numbers with the current catalog, and Next.js serves that first render as complete HTML from then on.
   - Leads live in a separate table the public page never reads, so a shared link can't leak an email even through a bug in the page.
   - **Cost:** a report's numbers can change after a catalog update, which ships with a deploy that also clears the cache. The page prints the price-check date.
5. **Rate limits and the spend cap live in Postgres, not in memory or Redis.**
   - Serverless instances don't share memory, so in-memory counters would let a visitor multiply their limit by the number of warm instances. Postgres was already there for reports. Using it for counters means one service fewer, and the same SQL is tested through PGlite.
   - The spend cap reserves each call's worst-case cost before calling, so parallel requests can't overshoot it.
   - **Cost:** one extra database round trip on each guarded request, which is negligible next to an LLM call.

## Docs

| File | What |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System diagram, data flow, stack choice, cost and latency bounds, scaling to 10,000 reports a day |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price the engine uses, with its official source and check date (generated from code) |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Quality tier per model and task, with benchmark evidence and judgment calls (generated from code) |
| [PROMPTS.md](PROMPTS.md) | The intake prompt and schema, why they're written that way, what failed, live test results |
| [TESTS.md](TESTS.md) | Every automated test and what it proves |
| [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md), [METRICS.md](METRICS.md), [LANDING_COPY.md](LANDING_COPY.md) | Go-to-market, economics, metrics and copy |
| [BUILD_LOG.md](BUILD_LOG.md), [RETRO.md](RETRO.md), [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Daily log, retrospective, user interviews |

## Where things live

| Path | What |
| --- | --- |
| `src/data/models.ts` | Pricing catalog: every price with its official source URL and check date |
| `src/data/tiers.ts` | Quality tier of each model per task type, with evidence and sources |
| `src/lib/workload.ts` | The workload schema (zod), shared by the form, the intake parser and the API |
| `src/lib/engine/` | Deterministic cost engine: costing, lever pipeline, explanations |
| `src/lib/intake/` | Plain-English intake: prompt, output schema, unit conversion, rate limits and spend cap |
| `src/lib/server/` | Postgres access, reports, leads, shared rate-limit counters, email |
| `src/app/api/` | `intake` (the only LLM call), `reports`, `leads` |
| `src/app/r/[id]/` | Public report page and its Open Graph image |
| `src/components/` | Calculator (form, intake box, review marks) and report sections |
