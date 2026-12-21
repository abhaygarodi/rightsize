# Tests

Run everything with `npm test` (vitest): 65 tests in 11 files, no API keys or database needed. CI runs the same command on every push to `main`, after lint and type-check.

Run one file with `npx vitest run <path>`.

The live intake check (`npm run eval:intake`, real Gemini calls, needs a key) is separate from the unit tests and is not run in CI; its cases and results are in [PROMPTS.md](PROMPTS.md#live-test).

## Cost engine: `src/lib/engine/optimise.test.ts`

| Test | What it proves |
| --- | --- |
| does not double-count: lever savings add up exactly to current minus optimised | The five lever savings sum to current cost minus final cost, and none is negative. |
| prices caching on the recommended model, not on the model being replaced | Opus 5.5 → Haiku 5.5 (same provider): the caching saving is Haiku's ($216), not the $9,120 that caching Opus would have shown. |
| applies batch on top of caching, then the 20% commitment on what is left | Batch discounts only the deferrable half; the Meterline 20% applies to the remaining bill. |
| does not count automatic caching on a cheaper provider as a separate saving | Across providers the pick is Mistral 5 Nano, which caches automatically: its cached price is part of the downgrade, and the caching lever shows $0. |
| routes the assumed share of easy requests to the provider's small model | 40% of chat traffic goes to Haiku 5.5, 60% stays on Opus 5.5: $1,400 → $854. |
| does not turn on opt-in caching when low volume makes the write premium a loss | At 500 requests/month the 1.25× cache write costs more than it saves, so caching stays off; at 500,000 it turns on. |
| moves deferrable DeepSeek traffic to off-peak hours | DeepSeek has no batch API; off-peak pricing plays that role ($326.25 → $270). |
| never recommends a pricier model, even when the current one is below the quality bar | Flags the quality gap instead of "saving" by upgrading. |
| reports no savings for an already-efficient setup instead of inventing them | Mistral 5 Nano on good-enough classification is already the cheapest fit: $0 savings and the "efficient" band. |
| adds lines up and annualises the monthly savings | Report totals equal the sum of the lines; annual = 12 × monthly. |
| bands savings: under $50 or under 5% is efficient, $1,000+ is high | Thresholds that decide what the results page says. |

## Cost arithmetic: `src/lib/engine/cost.test.ts`

| Test | What it proves |
| --- | --- |
| prices a plain workload from the published per-token rates | 10k × (2,000 in × $2 + 500 out × $10) / 1M = $90. |
| prices cache hits at the cached rate when traffic keeps the cache warm | Automatic caching on GPT-6.2 Sol at high volume. |
| charges the write premium on misses for opt-in caching providers | Exact expected cost with an 8% hit rate at one request an hour. |
| ignores caching when the prefix is shorter than the provider minimum | A 500-token prefix is never cached on OpenAI (1,024 minimum). |
| applies long-context rates above the threshold | Haiku 5.5 over 100K input tokens costs 5×. |
| bills only the deferred share at batch rates | 25% deferred at half price = 0.875 × the list cost. |
| cacheHitRate: near zero for sparse traffic and near one for dense traffic | Sanity bounds of the hit-rate model. |

## Pricing data: `src/data/catalog.test.ts`

| Test | What it proves |
| --- | --- |
| covers every provider with a flagship and a small current model | All seven providers have at least two tiers of model. |
| has exactly one sourced tier row per catalog model | Every model has a tier row, no row is orphaned, and every row cites sources that exist in the source list. |
| has unique ids, a source URL and a check date for every price | Every price traces to a page. |
| keeps discounted rates below list rates | Catches typos such as a batch price above the list price. |
| gives every model a tier decision for every task type | No model/task pair is left undefined. |

## Input validation: `src/lib/workload.test.ts`

| Test | What it proves |
| --- | --- |
| accepts a complete line and fills defaults | The shared schema parses a normal line. |
| rejects unknown models, shares outside 0-1 and fractional request counts | Invalid input never reaches the engine. |
| caps the number of lines | 1-20 lines per workload. |

## LLM output validation: `src/lib/intake/schema.test.ts`

| Test | What it proves |
| --- | --- |
| accepts a well-formed reading of the brief's example | The schema matches what a correct reading looks like. |
| rejects output that is not JSON (e.g. prose or a markdown fence) | Chatty or fenced output never gets parsed loosely. |
| rejects impossible numbers, unknown enums and missing fields | Negative volumes, unknown periods or task types, and missing keys all fail validation. |
| rejects more lines than the review screen allows | At most 10 lines per description. |
| sends Gemini the schema's shape without the bounds its decoder cannot serve | The wire schema has no min/max/length keywords (Gemini rejected them as "too many states"), and code still rejects a zero volume. |

## Intake normalisation: `src/lib/intake/normalise.test.ts`

| Test | What it proves |
| --- | --- |
| converts periods in code and marks the converted values | "200k per night" becomes 6,000,000 per month in code, marked *converted*. |
| marks a generic model name as a mapping, not as stated | "GPT-4-class" → GPT-6.3 Astra is flagged for review. |
| marks a model carried over from another workload as an assumption | The brief's nightly job gets the support bot's model, flagged *assumed*. |
| turns hints into lever inputs and fills sizes from task defaults, marked as assumed | Long system prompt → 70% cacheable; nightly → 100% batchable; defaults are flagged. |
| converts words and pages to tokens | 3 pages → 2,000 tokens; 150 words → 200 tokens. |
| leaves model and volume empty when the text doesn't give them | No invented numbers: the user must fill them in. |
| turns a model id we have no price for into a missing field, not a failed intake | An invented model never reaches the engine; the user picks one, and the rest of the reading survives. |
| treats an exact model name as stated | Only real mentions count as *stated*. |

## Intake service, fallback and abuse limits: `src/lib/intake/service.test.ts`

Uses a fake model, so no API key or network is needed.

| Test | What it proves |
| --- | --- |
| returns review-ready drafts for a valid reading | Happy path end to end. |
| falls back to the form when the model returns invalid data | Schema failure → clear message pointing to the form. |
| falls back when the model times out | Timeout → clear message, no crash. |
| works with AI turned off | No key → the tool still works through the form. |
| rejects over-long input before calling the model | The 2,000-character limit is enforced before any spend. |
| rate-limits one IP without affecting another | 3 calls a minute per IP. |
| stops calling the model once the daily budget is used | Worst-case cost is reserved before each call; real spend never exceeds the cap. |
| keeps visitor text from closing the prompt's data block | `</workload>` in the input cannot break out of the data tags. |

## Generated docs: `src/lib/docs.test.ts`

| Test | What it proves |
| --- | --- |
| PRICING_SOURCES.md matches the prices the engine uses | The doc is regenerated from the catalog; it cannot drift. |
| MODEL_TIERS.md matches the tiers the engine uses | The tier table and its evidence are regenerated from `src/data/tiers.ts`. |
| PROMPTS.md quotes the system prompt the app actually sends | The prompt in the doc is the prompt in the code. |

## Workload form: `src/lib/form.test.ts`

| Test | What it proves |
| --- | --- |
| reads amounts the way people type them | "40k", "1.2M", "40,000" and "6 000" parse; "forty" and negatives don't. |
| turns a complete line into an engine line, with percentages as shares | 70% in the form becomes 0.7 in the engine. |
| names every field that blocks the calculation | Each missing or invalid field gets its own message, so the form can focus it. |
| keeps the intake's provenance so the review screen can flag inferred values | Stated / converted / assumed / missing marks survive into the form. |
| restores saved state defensively and falls back to a blank form | Corrupt or old localStorage never crashes the page; an emptied field stays empty after reload. |

## Transactional email: `src/lib/server/email.test.ts`

| Test | What it proves |
| --- | --- |
| links to the report and states the savings | The email carries the public report URL and the monthly figure. |
| does not claim savings for an already-efficient setup | The "efficient" email says so instead of quoting a saving. |
| sends through Resend's API and reports failures without throwing | Posts to Resend with the right recipient; a Resend error comes back as a result, never as an exception, so the lead is still saved. |

## Storage and shared rate limits: `src/lib/server/storage.test.ts`

Runs against PGlite (Postgres compiled to WebAssembly) in memory, with the same schema and SQL as production.

| Test | What it proves |
| --- | --- |
| saves a report and loads the same workload back by its public id | Round trip through Postgres. |
| never exposes lead details on the public report | Email, company and role live in a separate table and never reach the public page. |
| stores a lead once per report, email and intent | Submitting twice doesn't create duplicates or send a second email. |
| rejects bad lead input: invalid email, unknown intent, a filled honeypot | Validation runs before anything is stored. |
| returns nothing for malformed or unknown report ids | Guessing ids gets a 404, not an error. |
| count across calls and block past the limit | Rate-limit counters are shared across server instances, not kept in memory. |
| restart a counter once its window has expired | A blocked IP gets through again after the window. |
