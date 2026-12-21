# Go-to-market

## Target user

**The founding engineer or first platform engineer at a seed-to-Series-A B2B SaaS company (10–60 people) that shipped an LLM feature in the last year and now spends $3k–$50k a month on model APIs.**

They picked one frontier model at launch because it was safe, wired it into everything and moved on. Nobody owns the bill: the founder sees it, the engineer can change it, and neither has an afternoon to compare 30 models.

Not the target:
- Hobbyists under $500 a month: nothing to save, nothing for Meterline to sell.
- Enterprises over $200k a month: they negotiate directly with providers.

## The moment they need it

- **The invoice jump.** "Why is our OpenAI bill $18k?" in the founders' Slack, usually after a launch or a big customer onboarding.
- **Credits running out.** Startup cloud credits stop covering inference, and the real cost lands on the P&L.
- **Fundraising prep.** Gross margin gets scrutinised, and inference is now a top cost of goods sold.

They search for "reduce OpenAI API costs", "cheaper alternative to GPT-x", "Claude prompt caching pricing" or "LLM cost calculator".

## Where they spend time

- **Hacker News:** Show HN, and threads about provider price changes.
- **Reddit:** r/LLMDevs, r/LocalLLaMA, r/OpenAI, r/ClaudeAI.
- **Newsletters:** Latent Space, Simon Willison's newsletter, TLDR AI, The Pragmatic Engineer.
- **Discord:** the Latent Space, LangChain and Vercel AI SDK servers.
- **X:** AI engineers posting "we cut our bill by X%" threads.

## First 100 users in 30 days, no paid budget

A user is someone who runs a report on their own workload.

1. **Week 1: a data post.**
   - **What:** what the pricing research found that most teams don't know. Automatic caching is already in OpenAI and Gemini bills. Anthropic's cache write premium loses money at low volume. DeepSeek's off-peak discount is a batch API in disguise. Each finding links to a pre-filled report.
   - **Where:** Show HN on a Tuesday morning US time, then r/LLMDevs.
   - **Target:** 40 reports.
2. **Weeks 1–2: replies, not posts.** Daily, find people on X and Reddit complaining about their LLM bill. Reply with a report built from the numbers they posted. Twenty replies a week at a 1-in-4 hit rate is 10 reports a week.
3. **Week 2: my three interviewees.** Send each their own report and ask them to forward it to one peer. Target: 6 reports.
4. **Week 3: a price-change hook.** Providers change prices every few weeks. Within 24 hours of the next change, post "what this does to a typical bill" with before/after report links. Target: 20 reports.
5. **Week 4: Product Hunt**, with every report's preview card showing its savings figure. Target: 25 reports.

That adds up to about 110 reports, before counting the visitors that shared reports bring back.

## A channel only Meterline can use

**Meterline's routed traffic.** Meterline's gateway sees real customers' request mix: task types, token sizes, and which requests a small model handled. With permission, Meterline can publish anonymised case reports that are real Rightsize reports built from that traffic ("30-person support-software company, $14k → $5k a month"), each ending in "check yours". No independent tool has that data.

Account managers can also send Rightsize to prospects too small for a contract today, who come back when their bill grows.

## Good week-1 numbers

| Metric | Good |
| --- | --- |
| Visitors | 1,500 (a few hours on the Show HN front page) |
| Reports run | 150 (10% of visitors) |
| Reports saving at least $1,000 a month | 30 (20% of reports) |
| Emails left | 25 |
| Meterline calls booked | 2–3 |
| Intake falling back to the form | under 15% |

The number I'd check first is the share of reports saving at least $1,000 a month. If most save under $50, the launch reached the wrong people, however many visitors it had.
