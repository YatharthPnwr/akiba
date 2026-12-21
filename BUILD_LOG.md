# Build log

## Day 1 — 2026-12-18
**Hours worked:** 0.5

**Shipped today:**
- No code today.
- Reached out to 2 people who pay for LLM APIs to ask for customer conversations.

**Learned:** Nothing technical yet.

**Stuck on:** Nothing yet.

**Tomorrow:** Set up the project and start on the pricing catalog.

## Day 2 — 2026-12-19
**Hours worked:** 3

**Shipped today:**
- Set up the Next.js project with TypeScript and a Vitest test skeleton. Continuous integration runs linting, type checks and tests on every push.
- Gathered pricing from the official docs of all 6 providers and generated `PRICING_SOURCES.md` from it. A test fails if `PRICING_SOURCES.md` and the price catalog in code ever disagree.
- Created `cost.ts`, which calculates the monthly cost of a workload line on a given model.
- Created `recommend.ts`, which so far covers only the downgrade lever of the optimization steps.
- Assumptions made today are listed in DEVLOG.md (2026-12-19).

**Learned:**
- There are several separate techniques for cutting a company's AI costs.
- Batch processing was new to me. I had no idea the big AI providers offer a discount if you give up getting the answer immediately.

**Stuck on:**
- The cache hit rate. Providers usually keep a cache for about 5 minutes (the TTL). After that the cached data is deleted, and the next request has to pay to write those tokens to the cache again. I don't yet know how to decide whether caching pays off for users with relatively few requests. For now the hit rate is fixed at 90%; I need to find a better way tomorrow.

**Tomorrow:**
- Finish implementing the cost engine's optimizer.

## Day 3 — 2026-12-20
**Hours worked:** 4

**Shipped today:**
- Solved yesterday's caching problem: the cache hit rate now depends on traffic (time between requests compared with each provider's cache lifetime).
- Implemented all 5 levers that lower cost: downgrade, routing, caching, batch and the Meterline 20% commit.
- `runEngine` picks the cheapest of 4 plans for each line and totals the workload.
- Fixed a bug: a line that stays on its model now gets an honest reason (legacy model, below the quality bar, or truly the cheapest).
- Sent interview questions to my first interviewee.
- Assumptions made today are listed in DEVLOG.md (2026-12-20).

**Learned:**
- The original plan had a single path: run the levers in a fixed order (downgrade → routing → caching → batch → Meterline 20%). But always downgrading when it's cheaper and then routing isn't always the best plan, because the levers affect each other.
- A downgrade can move the line to another provider. Routing sends easy requests to that provider's small model, and if it has no small model rated for the task, routing isn't possible. Staying on the original provider and routing to its small model can be cheaper.
- Splitting traffic also weakens caching: each model keeps its own cache, so fewer requests per model means a colder cache.
- So the engine tries 4 plans: stay, downgrade, route, and downgrade + route. It runs caching, batch and commit on each and keeps the cheapest. "Stay" is included so the result is never worse than changing nothing.

**Stuck on:**
- Started the day still stuck on the cache hit rate problem from Day 2. Solved it by working out the average time between requests (43,200 minutes in a month ÷ requests per month) and comparing it with how long each provider keeps the cache.

**Tomorrow:**
- Add a property test that checks the lever savings always add up to the total saving.
- Add the real model tiers per task type and generate `MODEL_TIERS.md` from them.
- Build the results page with the lever chart, save reports to the database, and do the first deploy.
