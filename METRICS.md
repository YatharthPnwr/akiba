# Metrics

## North Star

**The monthly spend left on reports that ask for a call.** For every report whose owner asks Meterline to get in touch, take what they'd still spend at list price after the savings, and add it up for the month.

Meterline earns a margin on that spend, so if the number grows, the business can grow. The alternatives all look good while nothing useful happens:

- **Daily active users:** people check a bill when an invoice surprises them, a few times a year. Someone who has to come back daily isn't getting an answer.
- **Number of reports:** a hundred students pricing toy projects would double it.
- **Total savings shown:** the biggest savings often leave the smallest bills. Our sample support workload drops from $3,150 to $180 a month, and Meterline would earn about $27 a month on that.

## Three inputs that drive it

1. **Visitors who price their own workload.** Not the example. Target: 20%. This is where the landing page and the plain-English box either work or don't.
2. **New reports per shared report.** How many people who open a shared link go on to price their own bill. Target: 0.3, so ten saved reports bring three more.
3. **Large-savings reports that ask for a call.** Of the reports showing over $1,000 a month in savings, how many tick "contact me". Target: 12%. Below about 9.5%, the plan in [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) loses money in the first year.

## What I'd instrument first

The database already holds saved reports and leads, enough to work out the North Star. It knows nothing about people who looked and left, so I can't measure the first input yet.

I'd add one anonymous event, sent when someone prices their own workload:

- whether they used the description or the form
- which of our estimates they corrected before pricing
- the savings band: under $50, in between, or over $1,000 a month
- the site they came from

The corrections matter most. If people keep changing the same field, the intake prompt is getting it wrong, and I'd know which rule to fix. The event wouldn't include the description, the line names or an IP address.

## The number that would change my direction

**After 200 large-savings reports, fewer than 10 asking for a call.** That's 5%, about half of what break-even needs, and more traffic wouldn't fix it.

My guess is that the reason would be doubt: people believe the arithmetic but not that a cheaper model can do their job. I'd stop working on traffic and build the live spot-check from the brief, where you paste a real prompt and compare both models' answers.

One more warning sign: if the typical bill left over on those call requests is under $2,000 a month, Meterline earns less than $300 a month from each. Then the tool is reaching the wrong teams, and I'd rewrite the landing page for people running coding agents.
