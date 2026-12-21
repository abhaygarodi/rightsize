# Rightsize

Rightsize tells an engineering team what its LLM API bill should be. You describe your workload (which model, how many requests, how long the prompts are, what the task is) and it shows what you spend today, which cheaper models meet your quality bar, which pricing levers you are missing (caching, batch, routing) and how much that is worth per month and per year.

It is built for the engineer or founder who picked one model at launch and never went back to check.

> Status: in progress (6-day build). The cost engine, pricing catalog and CI are in place; the web UI, plain-English intake, lead capture and share pages are being built. See [BUILD_LOG.md](BUILD_LOG.md).

## Quick start

Requires Node.js 24.

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit tests (vitest)
npm run lint
npm run typecheck
npm run docs:pricing # regenerate PRICING_SOURCES.md after changing src/data/models.ts
```

## Where things live

| Path | What |
| --- | --- |
| `src/data/models.ts` | Pricing catalog: every price with its official source URL and check date |
| `src/data/tiers.ts` | Quality tier of each model per task type |
| `src/lib/workload.ts` | The workload schema (zod), shared by the form, the intake parser and the API |
| `src/lib/engine/` | Deterministic cost engine: costing, lever pipeline, explanations |
| `PRICING_SOURCES.md` | Generated from the catalog; a test fails if it is out of date |
