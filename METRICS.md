# Metrics

People use Rightsize a few times a year: when the bill jumps, when prices change, before a fundraise. Daily actives would measure the wrong thing. Success is a team with a real bill finding a real saving and trusting it enough to act.

## North Star: qualified calls booked per week

A qualified call is a Meterline call booked from a report that shows at least $1,000 a month in savings.

It measures both sides at once:
- **For the user:** they found a saving worth acting on and trusted the numbers enough to talk to someone.
- **For Meterline:** it's pipeline, the only thing that pays for the tool ([UNIT_ECONOMICS.md](UNIT_ECONOMICS.md)).

Total reports would be a vanity number: it grows with toy workloads. Revenue lags by a quarter, too slow to steer by.

## Three input metrics

1. **Reports by new visitors per week, by source** (Show HN, Reddit, newsletters, shared links, case reports). Shows which channel works and what a report costs.
2. **Share of reports saving at least $1,000 a month.** Did we reach teams with real spend? 5,000 hobbyists can inflate the first metric and do nothing for the North Star.
3. **Call rate on those reports.** Do people trust the result and the offer? The economics need about 8–9%.

**Secondary: shared links that turn into new reports.** That's the growth loop the share card is built for. At 0.3 new reports per report, every channel's output grows by about 40%.

## What I'd instrument first

The database already records reports, with their source and savings band, and leads, with their intent. So the first work is what's missing:

1. **Landing views, and reports started.** Track them with the referrer and UTM tags, through cookie-free analytics (Vercel Web Analytics or Plausible).
2. **A `ref=share` tag on shared links**, carried into the next report's source. Without it, the share loop can't be measured.
3. **Intake outcomes.** The failure reason, and how many read values the user edited before calculating. Many edits mean the reading is wrong even when it's valid JSON.
4. **What happens after a call is booked.** Booked, held and closed, from Meterline's CRM, joined on report id.

## The number that would change direction

**After 1,000 reports, if fewer than 10% save at least $1,000 a month, I'd change who we target, not the product.** It would mean the tool reaches teams Meterline can't sell to. I'd move effort from broad launches to case reports and direct outreach to companies with real AI spend.

If that share is healthy but **under 2% of those reports book a call**, the problem is trust or the offer. I'd go back to user conversations and test a lighter next step, such as a free 30-minute workload review instead of a sales call.
