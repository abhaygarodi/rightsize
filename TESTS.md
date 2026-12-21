# Tests

Run everything with `npm test` (vitest). CI runs the same command on every push to `main`, after lint and type-check.

Run one file with `npx vitest run <path>`.

## Cost engine: `src/lib/engine/optimise.test.ts`

| Test | What it proves |
| --- | --- |
| does not double-count: lever savings add up exactly to current minus optimised | The five lever savings sum to current cost minus final cost, and none is negative. |
| prices caching on the recommended model, not on the model being replaced | Opus 5.5 → Haiku 5.5: the caching saving is Haiku's ($216), not the $9,120 that caching Opus would have shown. |
| applies batch on top of caching, then the 20% commitment on what is left | Batch discounts only the deferrable half; the Meterline 20% applies to the remaining bill. |
| routes the assumed share of easy requests to the provider's small model | 40% of chat traffic goes to Haiku 5.5, 60% stays on Opus 5.5: $1,400 → $854. |
| does not turn on opt-in caching when low volume makes the write premium a loss | At 500 requests/month the 1.25× cache write costs more than it saves, so caching stays off; at 500,000 it turns on. |
| moves deferrable DeepSeek traffic to off-peak hours | DeepSeek has no batch API; off-peak pricing plays that role ($326.25 → $270). |
| never recommends a pricier model, even when the current one is below the quality bar | Flags the quality gap instead of "saving" by upgrading. |
| reports no savings for an already-efficient setup instead of inventing them | A cheap, well-fitted model gets $0 savings and the "efficient" band. |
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

## Pricing data: `src/data/catalog.test.ts`, `src/data/pricing-doc.test.ts`

| Test | What it proves |
| --- | --- |
| covers every provider with a flagship and a small current model | All seven providers have at least two tiers of model. |
| has unique ids, a source URL and a check date for every price | Every price traces to a page. |
| keeps discounted rates below list rates | Catches typos such as a batch price above the list price. |
| gives every model a tier decision for every task type | No model/task pair is left undefined. |
| PRICING_SOURCES.md matches the prices the engine uses | The doc is regenerated from the catalog; it cannot drift. |

## Input validation: `src/lib/workload.test.ts`

| Test | What it proves |
| --- | --- |
| accepts a complete line and fills defaults | The shared schema parses a normal line. |
| rejects unknown models, shares outside 0-1 and fractional request counts | Invalid input never reaches the engine. |
| caps the number of lines | 1-20 lines per workload. |
