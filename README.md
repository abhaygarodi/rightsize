# Rightsize

Rightsize tells an engineering team what its LLM API bill should be. You describe your workload (which model, how many requests, how long the prompts are, what the task is) and it shows what you spend today, which cheaper models meet your quality bar, which pricing levers you are missing (caching, batch, routing) and how much that is worth per month and per year.

It is built for the engineer or founder who picked one model at launch and never went back to check.

> Status: in progress (6-day build). The cost engine, pricing catalog, plain-English intake API and CI are in place; the web UI, lead capture and share pages are being built. See [BUILD_LOG.md](BUILD_LOG.md).

## Quick start

Requires Node.js 24.

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit tests (vitest)
npm run lint
npm run typecheck
npm run docs         # regenerate PRICING_SOURCES.md and the prompt in PROMPTS.md
```

## Environment variables

Copy `.env.example` to `.env.local`. Everything is optional: with no key the app works through the manual form.

| Variable | Default | What |
| --- | --- | --- |
| `GEMINI_API_KEY` | (none) | Free key from https://aistudio.google.com/apikey, for the plain-English intake |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Model used for intake |
| `INTAKE_AI_ENABLED` | `true` | Set to `false` to switch the AI intake off |
| `INTAKE_LIMIT_PER_MINUTE` / `INTAKE_LIMIT_PER_DAY` | 3 / 20 | Per-IP limits on the intake endpoint |
| `INTAKE_DAILY_BUDGET_USD` | 1 | Hard daily spend cap for intake calls (never above 5) |

## Where things live

| Path | What |
| --- | --- |
| `src/data/models.ts` | Pricing catalog: every price with its official source URL and check date |
| `src/data/tiers.ts` | Quality tier of each model per task type |
| `src/lib/workload.ts` | The workload schema (zod), shared by the form, the intake parser and the API |
| `src/lib/engine/` | Deterministic cost engine: costing, lever pipeline, explanations |
| `src/lib/intake/` | Plain-English intake: prompt, output schema, unit conversion, rate limits and spend cap |
| `src/app/api/intake/route.ts` | `POST /api/intake`: the only endpoint that calls an LLM |
| `PRICING_SOURCES.md`, `PROMPTS.md` | Generated from code where they quote it; a test fails if they are out of date |
