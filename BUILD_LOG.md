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
