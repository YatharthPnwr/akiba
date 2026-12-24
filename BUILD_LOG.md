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

## Day 4 — 2026-12-21
**Hours worked:** 5

**Shipped today:**
- Property test: the engine is checked on 1,000 random workloads per rule (lever savings add up exactly to the total saving, the result is never worse than current × 0.8, a lever already in use saves $0, the 20% commit comes last, routing shares add up to 100%).
- The property test found a bug: when every request was marked easy, routing left an empty 0% slice on the big model. Fixed, so the whole line moves to the small model.
- Real model tiers from Artificial Analysis benchmarks (Intelligence Index and GDPval Elo), with a different bar per task type. `MODEL_TIERS.md` is generated from the code.
- One Zod schema validates every workload line (unknown models, out-of-range numbers, extra fields, duplicate ids). The form, the intake and the save API all use it.
- Workload form: each line shows what it costs today, edits are saved in the browser and survive a reload.

**Learned:**
- `fc.assert` in fast-check returns a Promise. Without `await`, a failing property still showed as passed. I found this by breaking the code on purpose, and after the fix the test caught the easyShare bug.
- Coding and agentic benchmark scores are mostly published as charts, not readable numbers. So I used one general score with a different bar per task, and wrote down the limits in `MODEL_TIERS.md`.
- Typing "10.5" in the form saved 10, because "1" and "10" are valid along the way. Now the total waits until every field is valid.

**Stuck on:**
- Benchmark sites disagreed with each other, and task-specific scores weren't readable. Settled on one source plus clear rules for estimated and judgment placements.
- The results page, database and first deploy planned for today didn't happen, because tiers and validation took longer than expected.

**Tomorrow:**
- Results page with the lever chart and top 3 options, then the first Vercel deploy.
- Neon database, saving reports and the `/r/[slug]` share page.
- Plain-English intake (Haiku 5.5) with rate limit and spend cap, then the lead form.


## Day 5 — 2026-12-22
**Hours worked:** 3

**Shipped today:**
- Results page: the yearly saving up front, a chart of what each lever contributes, a plan for every line with the reason and the top 3 models, and a 3D "savings pass" card built to be screenshotted.
- First deploy on Vercel, with a Neon Postgres database. "Save & share" re-runs the engine on the server and gives each report its own page at `/r/[slug]` with a share image that shows the saving.
- Plain-English intake: describe your usage in a sentence and the form fills itself in. Every value the model guessed is marked, and the form still works if the AI is off or fails.
- The intake prompt went through three versions in one afternoon, each tested on the live site. The inputs that broke it are in `PROMPTS.md`.
- Lead form after the results, with rate limits and a hidden field that catches bots.
- Assumptions made today are listed in DEVLOG.md (2026-12-22).

**Learned:**
- "Structured output" is not a guarantee. Groq checks the answer against my schema only after writing it, so one unexpected value turned a good answer into an error. Now the rejected answer is checked again by my own Zod schema and rescued if it's usable.
- Free tiers aren't equal. Google's free tier may use what you send to improve its products, which is wrong for a visitor's workload details. Groq doesn't keep it by default, so I switched the plan from Claude Haiku to a free model on Groq.
- Where the server runs matters. My functions ran in Mumbai while the database sat in the US, so every query crossed the world. Both are in the same region now.

**Stuck on:**
- Transactional email. Providers only deliver to other people from a verified domain, and I don't have one. I skipped it, show the report link on screen instead, and say so in the README.
- My own rate limit. It allows 8 descriptions an hour, so it blocked me while I was testing prompt fixes and I had to wait for the hour to roll over.

**Tomorrow:**
- Polish the landing page, check accessibility and Lighthouse scores, and write the remaining docs.

## Day 6 — 2026-12-23
**Hours worked:** 0

**Shipped today:** Nothing. The app itself was mostly done, and I was waiting for interview answers from the CEO of NetWeb, who I'd sent questions to on 20 December. The polish and the remaining docs move to the last day.

**Learned:** Nothing new.

**Stuck on:** Those interview answers. They haven't come yet.

**Tomorrow:** Landing page polish, all remaining docs, a full check of the live site, then submit.

## Day 7 — 2026-12-24
**Hours worked:** 2.5

**Shipped today:**
- Redesigned the whole site as a shop receipt: a landing page that starts with the description box, a results page, the shared report page and its preview image. Works on phones, in dark mode and with a keyboard only.
- Then replaced most of the explaining text with pictures, because the results were too much to read. Each line now shows today's model crossed out next to its replacement, with the requests flowing or splitting between them. The bill shrinks step by step in a chart, and the five steps on the landing page are drawings over one real calculation.
- Turned the shared report into a poster for posting on X: the savings pass hangs at the top between the crossed-out models and the new ones, with four charts below it and the written plan behind a button. The link preview image matches it.
- A review step. What the AI understood is shown first, with its estimates highlighted, and nothing is priced until you confirm it.
- Added Claude Opus 5.6 and Sonnet 5.6, which came out on 21 December, and checked the other providers' list prices again.
- Tested the live site from start to finish and fixed what broke: a nightly job over 5,000 calls was read as 30 requests a month, three visitors at once used up the AI's free limit, the receipt was a cent out, and dead report links led nowhere.
- Three people answered my interview questions in writing, and two of them tried Akiba on their own projects. Fixed what they caught the same evening: a bill that was already fine still crossed out the model, an AI agent was offered a batch discount it can't use, token counts they had typed were marked as our estimates, and a free model was given a bill. Also rewrote the parts of the intake prompt that missed their repeated input.
- Built the email with the report link, using Resend. It's tested but switched off, because Resend only delivers to strangers from a verified domain and I don't have one.
- Lighthouse on mobile for the live site: performance 99, accessibility 100, best practices 100.
- Wrote the README, architecture, tests, go-to-market, unit economics, metrics and retro documents, and recorded the demo.
- Claude Code did most of today's building and drafting on my instructions. RETRO.md, question 4, has the details.
- Assumptions made today are listed in DEVLOG.md (2026-12-24).

**Learned:**
- One correct answer from an LLM proves very little. A sentence almost the same as today's broken one had worked on 22 December. The check that catches it now is in code, not in the prompt.
- The biggest savings can be the worst leads. My sample support bot saves 95% and leaves Meterline almost nothing to earn on. That changed the North Star metric to the spend that's left, not the savings.
- Two people using it for ten minutes found more than my own testing did. I had fixed the crossed-out model on the savings pass that same evening and missed it on the receipt and the cards.
- Launches bring fewer users than I expected. One founder on X said fifth place on Product Hunt got them 13 users.

**Stuck on:**
- The CEO of NetWeb never replied. I reached out on 18 December and sent questions on the 20th. I asked only two people that first day and should have asked ten, so all three conversations happened on the last evening, in writing.

**Tomorrow:** Nothing planned, because this is the submission. Next would be what the interviews asked for: uptime next to the price, rupee prices and usage import. Then a verified domain so the report can be emailed.
