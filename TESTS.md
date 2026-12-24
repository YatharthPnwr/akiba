# Tests

159 automated tests in 22 files. 64 cover the cost engine and 16 cover validating LLM output (the brief asks for at least 5 and 2).

## Run them

```bash
pnpm install
pnpm test                                          # everything, about a second
pnpm vitest run src/lib/engine                     # only the cost engine
pnpm vitest run src/lib/engine/properties.test.ts  # the no-double-counting proof
pnpm vitest run src/lib/intake                     # LLM output validation
```

They need no API keys, database or network. The same command runs on every push, in [CI](.github/workflows/ci.yml), after lint and type checks.

## What each file covers

| File | Tests | What it covers |
| --- | --- | --- |
| [`src/lib/engine/cost.test.ts`](src/lib/engine/cost.test.ts) | 14 | The cost formula: list prices, cache reads and writes, the minimum prefix, the traffic-based hit rate, and batch on only the share that can wait |
| [`src/lib/engine/recommend.test.ts`](src/lib/engine/recommend.test.ts) | 6 | Which models qualify for a task and quality bar, the ranking, and the reason shown when nothing is cheaper |
| [`src/lib/engine/plan.test.ts`](src/lib/engine/plan.test.ts) | 6 | Costing a line whose requests are split across two models |
| [`src/lib/engine/levers.test.ts`](src/lib/engine/levers.test.ts) | 16 | Each lever on its own, including when it should do nothing |
| [`src/lib/engine/index.test.ts`](src/lib/engine/index.test.ts) | 10 | Choosing between the four plans, totals, and the efficient and high-savings flags |
| [`src/lib/engine/properties.test.ts`](src/lib/engine/properties.test.ts) | 5 | **No double counting.** Five rules, each checked on 1,000 random workloads |
| [`src/lib/engine/schema.test.ts`](src/lib/engine/schema.test.ts) | 7 | Rejecting unknown models, out-of-range numbers, extra fields and duplicate ids |
| [`src/lib/intake/intake.test.ts`](src/lib/intake/intake.test.ts) | 16 | **Validating LLM output:** unknown models, bad numbers, missing values, the wrong shape, broken JSON, cut-off answers and timeouts. No network calls |
| [`src/lib/intake/prompts-doc.test.ts`](src/lib/intake/prompts-doc.test.ts) | 1 | PROMPTS.md contains the prompt the code sends |
| [`src/lib/pricing/catalog.test.ts`](src/lib/pricing/catalog.test.ts) | 3 | PRICING_SOURCES.md matches the catalog, and every price has a source and a date |
| [`src/lib/tiers/tiers.test.ts`](src/lib/tiers/tiers.test.ts) | 10 | MODEL_TIERS.md matches the code, and every tier follows from its score |
| [`src/lib/guards/rateLimit.test.ts`](src/lib/guards/rateLimit.test.ts) | 4 | Rate limits per visitor and for everyone, and that no raw IP is stored |
| [`src/lib/reports/create.test.ts`](src/lib/reports/create.test.ts) | 4 | Saving a report recalculates it on the server and ignores numbers sent by the browser |
| [`src/lib/leads/create.test.ts`](src/lib/leads/create.test.ts) | 4 | The lead form: validation, the spend band, the bot trap, and that nothing is stored on an error |
| [`src/lib/email/report.test.ts`](src/lib/email/report.test.ts) | 4 | The report email: the link goes to the right person, nothing is sent without a key and a sender, a refusal never loses the lead, and a small bill isn't promised savings |
| [`src/lib/results/present.test.ts`](src/lib/results/present.test.ts) | 19 | The shrinking-bill chart, the before and after pictures, trade-off wording, and receipt lines that add up to the cent |
| [`src/lib/results/badge.test.ts`](src/lib/results/badge.test.ts) | 4 | What the savings pass shows |
| [`src/lib/workload/lines.test.ts`](src/lib/workload/lines.test.ts) | 2 | The example bills: valid, and every step of "How it works" still saves |
| [`src/lib/workload/workload.test.ts`](src/lib/workload/workload.test.ts) | 16 | Number fields, and saving and restoring the workload in the browser |
| [`src/lib/format.test.ts`](src/lib/format.test.ts) | 5 | Dollar formatting |
| [`src/lib/copy.test.ts`](src/lib/copy.test.ts) | 2 | Headline and subheadline length, and that LANDING_COPY.md matches the page |
| [`src/lib/docs.test.ts`](src/lib/docs.test.ts) | 1 | This file lists every test file |

## How we know savings aren't counted twice

Every saving is the cost before a step minus the cost after it, so the savings should add up to the whole difference. `properties.test.ts` checks that on 1,000 random workloads, with random models, sizes and settings, to within a billionth of the amount. It also checks that:

- the plan never costs more than keeping today's model with Meterline's discount
- a line that already uses caching or batch gets no saving for it
- the commit comes last and takes exactly 20% of what's left
- a workload's total is the sum of its lines

I broke the engine on purpose to make sure these tests fail when they should. The first time, they didn't: [RETRO.md](RETRO.md), question 1.

## One worked by hand

The example on the home page is a support chatbot on Claude Sonnet 5.6: 50,000 requests a month, 1,500 tokens in, 300 out.

- Input: 50,000 × 1,500 = 75 million tokens, at $2 per million = $150
- Output: 50,000 × 300 = 15 million tokens, at $10 per million = $150
- Today: **$300 a month**, which is what the receipt says

## Not covered by automated tests

The interface. I checked it with a scripted browser run and by hand on the live site before submitting; the results are in [DEVLOG.md](DEVLOG.md) under 24 December.

## Every test

**`src/lib/engine/cost.test.ts`**

- monthlyCost > prices a plain line at list price
- monthlyCost > prices the repeated prefix with the provider's cache read and write prices
- monthlyCost > gives no caching saving when the prefix is below the provider's minimum
- monthlyCost > discounts only the deferrable share, and stacks cache + batch where allowed
- monthlyCost > drops the cache price inside batch when the provider says they don't stack
- monthlyCost > keeps a deferrable request off batch when its cached price is cheaper
- monthlyCost > ignores the batch lever for providers without a batch API
- cacheHitRate > is about 63% when requests arrive, on average, once per cache lifetime
- cacheHitRate > falls towards zero when requests are far apart
- cacheHitRate > never goes above the ceiling, however busy the line is
- cacheHitRate > is zero with no traffic
- caching on low traffic > costs more than no caching when the write premium outweighs rare hits
- caching on low traffic > saves money on the same line when traffic is heavy
- currentMonthlyCost > counts levers the line already uses, so they can't be claimed as savings later

**`src/lib/engine/recommend.test.ts`**

- chooseDowngrade > picks the cheapest model whose tier meets 'good enough'
- chooseDowngrade > never recommends a 'strong' model when the user needs frontier quality
- chooseDowngrade > allows 'workable' models only when the user asks for the cheapest that works
- rankCandidates > skips legacy and preview models even when they are cheaper
- chooseDowngrade: why a line stays > says so when the current model is legacy, not that it is the cheapest valid option
- chooseDowngrade: why a line stays > says so when the current model is below the quality bar

**`src/lib/engine/plan.test.ts`**

- initialState > runs the whole line on its current model with the levers it already uses
- lineCost > prices a one-model state exactly like monthlyCost
- lineCost > prices a split as the sum of each model's share of the requests
- lineCost > gives each model its own cache hit rate, based on the requests it gets
- lineCost > applies the Meterline commit as exactly 20% off the rest
- lineCost > rejects a state whose shares don't add up to 1

**`src/lib/engine/levers.test.ts`**

- applyDowngrade > moves the whole line to the cheapest model that meets the bar
- applyDowngrade > changes nothing when only the current model meets a frontier bar
- applyRouting > sends the task's default easy share to the provider's small model
- applyRouting > uses the line's own easy share when it has one
- applyRouting > moves the whole line, with no empty segment, when every request is easy
- applyRouting > does nothing for agentic work, where no requests are assumed easy
- applyRouting > does nothing when the small model isn't rated for the task
- applyRouting > does nothing when the line is already on the small model
- applyCaching > gives no caching saving to a line that already caches
- applyCaching > skips caching when traffic is too low to keep the cache warm
- applyCaching > turns caching on when it lowers the cost
- applyBatch > does nothing when no requests can wait
- applyBatch > does nothing for a provider without a batch API
- applyBatch > discounts only the deferrable share
- applyBatch > never batches an agent, whose steps wait for each other, unless the team already does
- applyCommit > takes Meterline's 20% off whatever spend remains

**`src/lib/engine/index.test.ts`**

- optimiseLine: choosing between the paths > downgrades and then routes when that is cheapest
- optimiseLine: choosing between the paths > routes without a downgrade when nothing cheaper meets the bar
- optimiseLine: choosing between the paths > keeps a downgrade step that costs more on its own when the plan still wins
- optimiseLine: choosing between the paths > never ends above the plan that keeps the current model
- optimiseLine: honesty about what the line already does > gives no caching saving to a line that already caches
- optimiseLine: honesty about what the line already does > warns that caching must be set up again after a switch to another provider
- runEngine > adds up the lines, the levers and the year
- runEngine > flags a small workload as already efficient
- runEngine > handles an empty workload
- flagFor > uses monthly savings: under $50 efficient, over $1,000 high

**`src/lib/engine/properties.test.ts`**

- engine properties (1,000 random lines each) > never double counts: the lever savings add up exactly to current - optimised
- engine properties (1,000 random lines each) > never recommends a plan that costs more than staying put with Meterline's discount
- engine properties (1,000 random lines each) > claims nothing for a lever the line already uses, and applies the commit last
- engine properties (1,000 random lines each) > ends every line on a valid plan: shares add up to 1
- engine properties (1,000 random lines each) > totals a whole workload as the sum of its lines and levers

**`src/lib/engine/schema.test.ts`**

- parseWorkload > accepts a valid workload and returns it unchanged
- parseWorkload > rejects a model id that is not in the catalog
- parseWorkload > rejects numbers out of range
- parseWorkload > rejects values that are not real numbers
- parseWorkload > rejects unknown task types, quality levels and extra fields
- parseWorkload > rejects an empty workload, too many lines, or repeated ids
- parseWorkload > rejects input that is not a list of lines at all

**`src/lib/intake/intake.test.ts`**

- intake output validation > turns a stated line into a workload line with nothing marked as guessed
- intake output validation > never lets an unknown model id through: falls back and asks the user to pick
- intake output validation > clamps out-of-range numbers and reads 60 as 60%
- intake output validation > asks the user to check a count that looks like job runs instead of items
- intake output validation > fills nulls with defaults and marks them, plus anything the model estimated
- intake output validation > doesn't call a token count our estimate when the visitor typed it
- intake output validation > reads the numbers in a description, including 6k, 1.5 million and 2 lakh
- intake output validation > says there is nothing to save when an unpriced model is free or self-hosted
- intake output validation > rejects an answer with the wrong shape
- intake output validation > keeps the user's text fenced as data
- extractWorkload > returns draft lines for a good answer, sending strict JSON schema output
- extractWorkload > falls back on invalid JSON, a cut-off answer, or no workload at all
- extractWorkload > reports provider limits as busy and other provider errors as upstream
- extractWorkload > asks the backup model when the main one is over its per-minute limit
- extractWorkload > rescues an answer the provider's strict check rejected, if our schema accepts it
- extractWorkload > gives up after the timeout

**`src/lib/intake/prompts-doc.test.ts`**

- PROMPTS.md > contains the prompt and schema the app actually sends

**`src/lib/pricing/catalog.test.ts`**

- pricing catalog > has unique ids and a dated official source for every row
- pricing catalog > covers six providers with a flagship and a small model each
- PRICING_SOURCES.md > is up to date with the catalog (run `pnpm pricing:docs` if this fails)

**`src/lib/tiers/tiers.test.ts`**

- tier data > covers every current catalog model, and only catalog models
- tier data > never tiers a legacy or preview model, so they are never recommended
- tier data > asks more of a model for harder tasks
- tier data > turns a score into a tier with the task's thresholds
- placeModel > uses the published index when there is one
- placeModel > estimates from the scored model with the nearest GDPval Elo
- placeModel > falls back to judgment when the Elo is far from every scored model, or missing
- placeModel > never rates a judgment placement above workable
- the engine with the real tiers > prices a line by default without any fixture
- MODEL_TIERS.md > is up to date with the tier data (run `pnpm tiers:docs` if this fails)

**`src/lib/guards/rateLimit.test.ts`**

- rate limit > rounds down to the start of the window
- rate limit > hashes the IP instead of storing it
- rate limit > blocks after the limit and resets in the next window
- rate limit > caps intake calls for everyone at once, whoever sends them

**`src/lib/reports/create.test.ts`**

- createReport > stores the workload with the result computed on the server
- createReport > ignores savings numbers sent by the browser
- createReport > rejects an invalid workload and stores nothing
- newSlug > makes 12-character URL-safe slugs that differ

**`src/lib/leads/create.test.ts`**

- createLead > saves the report and a lead whose numbers come from the server's engine run
- createLead > rejects a bad email or a request for nothing, and stores nothing
- createLead > stores the optional spend band and rejects one that isn't on the list
- createLead > pretends to accept a bot that filled the honeypot

**`src/lib/email/report.test.ts`**

- sendReportEmail > sends the report link to the person who asked for it
- sendReportEmail > stays off without a key or a sender
- sendReportEmail > says it wasn't sent when Resend refuses or can't be reached, instead of failing the lead
- sendReportEmail > doesn't promise savings on a bill that is already fine

**`src/lib/results/present.test.ts`**

- waterfall > starts each bar where the last step left the bill
- waterfall > makes room for a step that adds cost
- waterfall > walks the bill down in steps, and leaves out the ones that change nothing
- waterfall > draws nothing for an empty bill
- saving labels > says whether a step saves or adds cost
- saving labels > gives no share when today's bill is zero
- saving labels > summarises every lever for screen readers
- tradeOff > says when a cheaper model is rated lower and needs a new provider
- tradeOff > doesn't call a retired model unsuitable just because it has no rating
- tradeOff > recognises the model already in use
- keepReason > gives the small saving as the reason to stay, instead of naming a switch
- keepReason > keeps a good price apart from a low quality rating
- roundToTotal > makes printed parts add up to the printed total
- roundToTotal > puts the leftover cent on the largest part and leaves exact parts alone
- receiptLevers > adds up to the printed totals and leaves out levers that save nothing
- plan pictures > shows one node for a switch and two when easy requests are routed
- plan pictures > lists each model once, and only crosses out the ones no line uses any more
- plan pictures > leaves the maker out of a name that sits next to its logo
- plan pictures > tags each option with the same trade-off the sentence describes

**`src/lib/results/badge.test.ts`**

- badgeData > leads with annual savings and shows the model swap
- badgeData > shows spend instead of savings for an efficient workload
- badgeData > never crosses out a model it tells you to keep
- badgeData > summarises several lines and handles a zero bill

**`src/lib/workload/lines.test.ts`**

- example workloads > are valid lines
- example workloads > the How it works bill saves something at every step

**`src/lib/workload/workload.test.ts`**

- parseCount > accepts whole numbers with separators
- parseCount > rejects empty, decimal, negative and text input
- parseCount > enforces the bounds with readable messages
- parsePercent > turns a percentage into a share
- parsePercent > rejects values outside 0 to 100
- parsePercent > treats an empty optional field as not set
- parsePercent > formats shares back without float noise
- starter lines > pass the workload schema
- starter lines > fit the form's own limits
- loadWorkload / saveWorkload > shows the example on a first visit
- loadWorkload / saveWorkload > round-trips a saved workload
- loadWorkload / saveWorkload > ignores corrupt or invalid saved data instead of crashing
- loadWorkload / saveWorkload > reports failure when the browser refuses to read or save
- workload store > renders the example on the server, whatever the browser has saved
- workload store > saves a change, tells subscribers and finds it again on the next load
- workload store > keeps working when the browser refuses to save, and says so

**`src/lib/format.test.ts`**

- formatUsd > formats with thousands separators and two decimals
- formatUsd > formats zero
- formatUsdWhole > rounds to whole dollars
- formatUsdWhole > keeps the cents under a dollar, so a small bill never reads as $0
- formatUsdWhole > never shows -$0 for float noise

**`src/lib/copy.test.ts`**

- landing copy > stays within the brief's limits
- landing copy > matches LANDING_COPY.md

**`src/lib/docs.test.ts`**

- TESTS.md lists every test file
