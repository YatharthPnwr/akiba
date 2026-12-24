# Unit economics

These are assumptions, not data. The ones that matter most are in bold, and I'd replace them with real numbers first.

## The catch: the tool shrinks the bill Meterline earns on

Meterline resells capacity, so it earns on what a customer still spends after Akiba's advice, not on what they save. Two workloads run through the engine:

| Workload | Today | Left at list price, after the other levers |
| --- | --- | --- |
| Support bot and nightly summaries | $3,150 a month | $180 |
| Coding agent on Claude Opus 5.6, 150,000 requests | $16,500 a month | $3,345 |

The first saves 95% and is worth almost nothing to Meterline. Sales should rank leads by what's left, not by what's saved.

## What a customer is worth

Take the coding agent. Teams rarely switch everything, so I assume they take half the saving and still spend about **$10,000 a month at list price**.

- They pay Meterline 80% of list: $8,000 a month, or $96,000 a year.
- Meterline buys the same capacity at **35% off list**: $6,500.
- Gross profit: $1,500 a month, **$18,000 in the first year**.
- With 60% renewing for a second year: $18,000 × 1.6 = $28,800.

If Meterline only gets 25% off, that profit falls to $500 a month. No other number here matters as much.

## The funnel

| Step | Rate | Per 1,000 reports |
| --- | --- | --- |
| Report shows over $1,000 a month in savings | 25% | 250 |
| Books a call | 12% of those | 30 |
| Turns up | 75% | 22.5 |
| Buys | 20% | 4.5 |

So 0.45% of reports become customers.

## Cost to win a customer

I've priced my time at $50 an hour and a salesperson's at $75. Each win takes five 90-minute calls and eight hours of setup, about $1,160. The rest is the time each channel in [GTM.md](GTM.md) takes. Replies and emails reach people who already have a big bill, so I assume 50% and 75% of their reports show large savings.

| Channel | Time | Reports | Customers | Cost per customer | Paid back in |
| --- | --- | --- | --- | --- | --- |
| Replies | 75 h, $3,750 | 40 | 0.36 | $11,600 | 7.7 months |
| Posts | 25 h, $1,250 | 45 | 0.20 | $7,300 | 4.9 months |
| Emails | 20 h, $1,000 | 15 | 0.20 | $6,100 | 4.1 months |
| Gateway data (by month three) | 16 h, $800 | 60 | 0.27 | $4,100 | 2.7 months |

The first month costs $6,000 for 100 reports and should bring about 0.8 customers. One win pays for it three times over. Zero is a normal result too.

## What has to convert

A report costs $60 in month one. A customer brings $18,000 − $1,160 = $16,840 in the first year. Break-even is therefore one customer per 280 reports, or 0.36%.

With 75% turning up and 20% buying, **2.4% of all reports must book a call**. The plan assumes 3%, which isn't much room.

## What $1M ARR in 18 months would take

- $1,000,000 ÷ $96,000 = 11 customers paying in month 18.
- Some early ones won't renew, so sign 13.
- 13 ÷ 0.45% = about 2,900 reports in the first 16 months, leaving two months to close the last deals.
- 100 reports in month one, growing 8% a month, comes to about 3,000.

For that to happen, four things must be true: reports keep growing 8% a month, the funnel holds, customers still spend about $10,000 a month after the savings, and Meterline buys at 35% off.

I trust the third one least. It only works if Akiba reaches teams running agents and code on frontier models, not small support bots. And $1M in ARR is only $187,500 in gross profit, because most of the money goes on to the model providers.
