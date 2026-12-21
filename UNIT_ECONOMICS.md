# Unit economics

Every number is an assumption unless stated otherwise. What matters is the shape of the math and which assumption it is most sensitive to.

## What a converted customer is worth

- **The lead.** A customer who books a call has a report saving at least $1,000 a month. Typical list-price bill: **$12k a month**, about **$5k** after Rightsize's switches and Meterline's routing.
- **Revenue.** Meterline sells that capacity at 20% off list ($4,000) plus a **$300 gateway fee**: $4,300 a month, about **$51.6k a year**.
- **Cost.** Meterline buys capacity at 30% off list ($3,500).
  - Gross profit: $500 on capacity, plus about $270 on the fee at a 90% margin.
  - **Total: about $770 a month (18% margin).**
- **Lifetime.** 12-month contracts; average customer stays **2 years**.

**LTV ≈ $18.5k gross profit** ($103k of revenue).

The tension: Rightsize shrinks the bill Meterline sells against, from $12k to $5k here. That only works if Meterline wins contracts it otherwise wouldn't see, so the honest tool and the sales pitch must be the same thing.

## Customer acquisition cost by channel

There's no ad spend, so CAC is time: $50 an hour for writing and replies.

| Channel ([GTM.md](GTM.md)) | Effort | Reports | Per report |
| --- | --- | --- | --- |
| Show HN / Reddit data post | 10 h | 40 | $12.50 |
| Replies on X and Reddit | 5 h a week | 10 a week | $25 |
| Interviewee referrals | 2 h | 6 | $17 |
| Price-change posts | 4 h each | 20 | $10 |
| Product Hunt | 8 h | 25 | $16 |
| Meterline case reports | 6 h each | 30 (estimate) | $10 |

Blended, call it **$15 per report**. The tool itself costs almost nothing per report: an intake call is about $0.001 at paid Gemini prices, and hosting fits in free tiers at launch volume.

After the report:
- each booked call costs about 2 hours of sales time: **$150**;
- each won customer needs about **$1,000** of onboarding.

## Conversion rates needed

Profitable means **LTV ≥ 3 × CAC**, so CAC must stay under about **$6,200**. With *c* = report → call and *w* = call → customer:

`CAC = $15 / (c × w) + $150 / w + $1,000`

Assume *w* = 20%, which is low for a lead that has already seen its own savings:

- The call and onboarding terms come to $750 + $1,000. That leaves $4,450 for the report term.
- So c ≥ $15 / ($4,450 × 0.2) ≈ **1.7%**: about 1 call per 60 reports.
- If 20% of reports save at least $1,000 a month, **8–9% of those must book a call**.

**The funnel I'd plan on:**
- 20% of reports save at least $1,000 a month, and 5% of those book a call: **1% of all reports**.
- 20% of calls close, so **1 customer per 500 reports**.
- **CAC ≈ $9,250**: $7,500 for reports, $750 for calls, $1,000 onboarding.

That's 2:1 against LTV: positive, but short of 3:1. The biggest term is the cost of the 500 reports behind each customer. To reach 3:1, either:
- content drops to about $9 a report, or
- calls close at 30%, which brings CAC to about $6,500.

## What has to be true for $1M ARR in 18 months

At $51.6k per customer, **$1M ARR needs about 20 customers**, or about 23 allowing for early churn.

1. **Volume.** At 20% close that's about **115 calls**, so about **11,500 reports**. Committed contracts take 2–3 months to close, so those reports must arrive within 15 months: **about 770 a month**. That's 7× the first month's GTM target, sustained. It needs a repeatable channel (price-change posts and case reports), not a launch spike.
2. **The right users.** At least 20% of reports must come from teams spending over $5k a month. Going viral with hobbyists raises report volume, not revenue.
3. **Contract size.** Contracts must average about $4k a month after optimisation. At $1.3k a month, 3× the customers are needed.

If Meterline counts ARR as its margin instead of contract value, the bar is about 110 customers. This channel can't reach that alone in 18 months; it would be one source of pipeline among several.
