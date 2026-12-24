# Dev log

Running technical notes: assumptions, decisions, bugs and CI notes, in date order. The brief says to make reasonable assumptions instead of asking questions, so every assumption the engine relies on is written down here. The daily summary lives in BUILD_LOG.md.

## 2026-12-19

### Decisions
- **Name: Akiba.** Repo renamed from `llm-cost-optimizer` to `akiba`; GitHub redirects the old URL.
- **Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4, Vitest, deployed on Vercel.** One repo, no separate backend: route handlers keep API keys server-side, and `opengraph-image.tsx` covers the dynamic share image.
- **The cost engine is pure TypeScript with no I/O and no AI** (`src/lib/engine/`). The same code runs in the browser for instant results and on the server when a report is saved.
- **Prices are data, not prose.** `src/lib/pricing/catalog.ts` holds every price with its source URL and check date. `PRICING_SOURCES.md` is generated from it (`pnpm pricing:docs`), and a test fails if the file and the catalog disagree.
- **Downgrade ranking vs. downgrade saving.** Candidates are ranked by best-case cost (caching and batch on), because those levers get applied later anyway and a model with cheap cache reads can beat one with a lower list price. The downgrade's *saving* is measured at the line's current settings, so the caching and batch levers keep their own share and nothing is counted twice.
- **Legacy and preview models are accepted as the user's current model but never recommended.** People still run GPT-4o and Claude Sonnet 4.6, so the form must accept them, but recommending a model the provider is phasing out would be bad advice.

### Pricing assumptions (all prices checked 2026-12-19)
- **Cache hit rate: 90%** of cacheable prefixes. Steady traffic keeps caches warm, but TTLs expire (5 min on Anthropic by default) and every deploy starts cold. One constant in `cost.ts`; easy to change.
- **Cache writes:** priced at the provider's write rate where one exists (Anthropic 5-minute write = 1.25x input; OpenAI GPT-5.6+ = 1.25x input). Where a provider charges no write premium (Google implicit caching today, DeepSeek, Groq, Mistral), a miss is billed at the normal input price.
- **DeepSeek: peak-hour prices.** Off-peak is half price, but using peak avoids overstating savings for teams that run in the daytime. DeepSeek lists only two models, so it has no separate mid-tier.
- **Gemini 3.8 Flash price rises on 1 Jan 2027** (to $1.50 / $7.50). The catalog uses today's price and notes the change; re-check before launch.
- **Gemini 4 cache writes become 1.25x input on 12 Jan 2027.** Not modelled yet; noted in the catalog.
- **Mistral Large 4: $0.7 / $2.1** from the docs pricing table. The FAQ on mistral.ai/pricing says $0.5 / $1.5 for "Mistral Large"; the table is more specific, so it wins.
- **Mistral cached price:** where the table shows no cached price, the caching docs say cached tokens are billed at 10% of input, so Small 4 and Ministral 3 use 10%.
- **Batch + cache stacking:** Anthropic, OpenAI (GPT-5.4 and later) and Google stack. Groq explicitly does not. Mistral doesn't say, so Akiba assumes they don't (the conservative choice). OpenAI's batch table shows no cached rate for GPT-4o / GPT-4o mini, so those are treated as not stacking.
- **OpenAI cache minimum for models before GPT-5.6** is "varies with request settings"; Akiba assumes 1,024 tokens, the published minimum for GPT-5.6+.
- **Groq open-weight models:** Llama models on Groq show "Contact sales" with no public price, so the catalog uses GPT OSS 120B / 20B (open-weight, public prices) and Qwen3.8 27B (preview, accepted as input only).
- **Long-context price tiers** (OpenAI above 272K input tokens, Claude Haiku 5.5 above 100K) are recorded per model but not priced yet.

### Bugs
- **CI failed on the first push: `Cannot find name 'LayoutProps'`.** It passed locally because `.next/` existed from running the dev server, and Next.js generates route types like `LayoutProps` there. A fresh CI checkout had none. Fix: the `typecheck` script now runs `next typegen` before `tsc --noEmit`.
- **Vitest config warning** ("ESM syntax in a file loaded as CommonJS"). Renamed `vitest.config.ts` → `vitest.config.mts` and replaced `__dirname` (not defined in ES modules) with `fileURLToPath(new URL("./src", import.meta.url))`.

### AI tooling notes
- Pricing pages were read with Claude Code's web-fetch tool, one provider at a time. Its first summaries said Anthropic's and OpenAI's minimum cacheable prompt lengths were "not stated"; the verbatim page text showed 512 tokens (Anthropic's current models) and 1,024 tokens (OpenAI GPT-5.6+). Every number in the catalog was taken from quoted page text, not from summaries.

## 2026-12-20

### Brief-level assumptions
The brief rules out questions during the week, so these are the calls made where it is ambiguous.
- **Deadline: 24 Dec 2026, 11:59 PM IST.** The brief says "release date + 6 days"; the form says it closes 6 days after you receive it. Both were received on 18 Dec. The plan is to submit on the evening of 23 Dec to leave a buffer.
- **Required files: 14, not 13.** The brief lists 13 root files plus `.github/workflows/ci.yml`; the submission form lists 14 and adds `DEVLOG.md`, and its interview question names `USER_INTERVIEWS.md`. Both extra files are shipped. `CUSTOMER_CONVERSATIONS.md` holds the 150–300 word summaries the brief asks for; `USER_INTERVIEWS.md` holds the fuller notes. The two must never contradict each other.
- **LLM spend cap: $4/day in code, not $5.** The brief says a visitor must not be able to run up more than $5/day. The in-code cap reserves each call's worst-case cost before it runs, and the $1 gap covers calls already in flight and rounding. A hard limit in the Anthropic Console is the backstop if the code is wrong.
- **Intake model: Claude Haiku 5.5.** Turning a short description into a few structured lines is an extraction task, so a small, cheap model with structured output fits. The exact model ID and price are checked in the docs when the intake code is written.
- **Meterline commit: a flat 20% off list price**, as the brief tells us to assume. It is applied last, to whatever spend remains after the other levers, and reported as its own lever.
- **The $50 and $1,000 thresholds apply to monthly savings, not current spend.** The brief says "for savings over $1,000/month" (show Meterline) and "for savings under $50/month or an already-efficient setup" (say so honestly). The earlier plan used current spend; this follows the brief.

### Decisions
- **Reversed: the cache hit rate now depends on traffic instead of a fixed 90%.** A cache entry dies after a set time without use (its lifetime, or TTL), and each hit resets the clock. A line with 1,000 requests a month sends one request every 43 minutes on average, so with a 5-minute lifetime almost every request misses, and where the provider charges a write premium (Anthropic: 1.25x input), caching costs *more* than not caching. The fixed 90% would have shown those users a saving that doesn't exist.
  - Average gap between requests = 43,200 minutes per month ÷ requests per month.
  - Hit rate = 1 − e^(−lifetime ÷ gap). This treats requests as random arrivals: it is about 63% when the gap equals the lifetime, about 99% when the gap is a fifth of it, and close to 0 when requests are far apart. A simple "gap ≤ lifetime" cutoff was rejected because it has a cliff: 8,640 requests a month would get full hits and 8,600 none.
  - Capped at 95%, because deploys, evictions and quiet hours cause some misses even on busy lines.
  - Assumes a line's requests share one prefix and arrive evenly through the month. Real traffic is bunched into working hours, which makes hits more likely than this, so the estimate leans conservative.

### Cache lifetime assumptions (checked 2026-12-20)
- **Anthropic: 5 minutes, documented.** "By default, the cache has a 5-minute lifetime. The cache is refreshed for no additional cost each time the cached content is used." A 1-hour option exists at 2x input to write; Akiba prices the default.
- **OpenAI GPT-5.6 and later: 30 minutes, documented.** "`30m` (default)" and "A 30-minute read refreshes coverage to at least 30 minutes after that read." A 12-hour option exists at 2.5x input to write; Akiba prices the default.
- **OpenAI earlier models (GPT-4o, GPT-4o mini, GPT-5.4 mini): 30 minutes.** Organisations without Zero Data Retention default to `24h` retention, which "typically keeps entries available for around 30 minutes". Organisations with Zero Data Retention get `in_memory` ("around 5 to 10 minutes of inactivity"), which Akiba does not model.
- **Groq: 2 hours, documented.** "All cached data automatically expires after 2 hours without use."
- **Google: 5 minutes, assumed.** Implicit caching has a "best-effort time to live (TTL) of up to 24 hours" but "offers no guaranteed retention window". From 12 Jan 2027, Gemini 4 documents "a default minimum window (TTL) of 5 minutes", so 5 minutes is used now.
- **Mistral: 5 minutes, assumed.** The caching docs state no lifetime; 5 minutes matches the shortest documented lifetime elsewhere.
- **DeepSeek: 60 minutes, assumed.** The docs say an unused cache is "cleared, usually within a few hours to a few days". Akiba uses less than the low end of that range so it doesn't overstate savings.
- **Routing can follow a downgrade.** The brief describes routing as "a share of easy requests went to a small model and the rest stayed on the current one". Akiba reads "the current one" as the model the line ends up on. For each line the engine compares four paths and keeps the cheapest: stay; downgrade only; stay and route; downgrade then route. Caching, batch and the Meterline commit run on every path. "Stay" is in the list so the plan can never end above keeping the current model; on equal cost the simpler path wins. Easy requests go to the small model of the provider the line ends on, so traffic stays on one API, and only if that model is rated workable or better for the task and is cheaper. Each step's saving is measured from the state the previous step left, so routing after a downgrade claims only the extra saving, never the whole gap from the original model.
- **Easy-request share: task-type defaults for now, inferred from the user's description later.** Routing needs to know what share of a line's requests a small model could handle as well as the big one. Akiba can't see the requests, so it uses a stated assumption per task type: extraction 60%, summarisation 40%, chat 30%, RAG/Q&A 30%, code 15%, agentic 0%. These are judgment calls, not measurements. The target design is: a value the user types beats a value the intake LLM infers from their description (e.g. "most tickets are password resets"), which beats the task-type default, and the UI always shows which one was used. The intake part lands with the plain-English intake on Day 5.
- **Each lever is skipped, with a reason, if it wouldn't lower the cost.** Caching on a low-traffic line can cost more than no caching (see the hit-rate entry above), so the caching lever checks before switching on and says "too few requests to keep the cache warm". Routing and batch do the same check.
- **Routing's small model doesn't have to meet the user's quality bar, only be rated "workable" or better for the task.** The point of routing is that easy requests don't need the big model. Agentic work has an easy share of 0, so it is never routed.
- **Routed requests are assumed to be the same size as the rest.** In practice easy requests are often shorter, so moving them saves somewhat less than Akiba estimates. A separate token size for easy requests would make the form harder to fill in for a small gain, so this is disclosed instead.
- **Batch that drops the cache price is used only where it is cheaper.** Mistral and Groq don't apply cached-input pricing inside batch jobs. For a request with a long cached prefix, sending it normally can beat the batch discount, so the engine prices each deferrable request at the cheaper of the two, as a sensible team would.
- **A step can show a cost, not a saving.** A model with a higher list price but cheap cache reads can make the downgrade step negative ("costs more at your current settings") while the plan as a whole wins once caching is on. Akiba shows that step as negative instead of hiding it, because the steps must add up to the total. The reason text says the later steps make up for it.
- **When a line already uses caching or batch and the plan moves it to another provider, the reason says those must be set up again there.** The engine keeps them on, since the user has shown they can run them, but the work is not free.
- **Messages for a line that stays on its model say why.** "Already the cheapest model that meets your bar" is shown only when that is true. A legacy or preview model, or one rated below the user's bar, gets its own message.

## 2026-12-21

### Decisions
- **Model tiers come from one general score, not task benchmarks.** The plan was a separate benchmark per task type (e.g. SWE-bench for code). The leaderboards disagree with each other (different harnesses, self-reported numbers), and Artificial Analysis, the one independent source covering all six providers, shows per-model coding and agentic scores only as charts we couldn't read. So every model gets one score, its Intelligence Index v5.1, and harder task types need a higher score for the same tier. The thresholds are judgment calls and are listed in MODEL_TIERS.md.
- **Models with no index score:** if Artificial Analysis publishes a GDPval-AA Elo for the model, it takes the index of the scored model with the nearest Elo (within 100 points). Gemini 3.8 Flash and DeepSeek V4 Pro are placed this way. Otherwise (gpt-oss-120b, gpt-oss-20b, Mistral Small 4, Gemini 3.5 Flash-Lite, Ministral 3 3B) they are placed by judgment: "workable" for extraction and summarisation, "unsuitable" elsewhere, and labelled as judgment.
- **Scores are at each model's highest reasoning setting.** A model run at a lower setting may do worse than its tier says. Disclosed in MODEL_TIERS.md.
- **Gemini 3.8 Flash stays in the catalog** although Artificial Analysis marks it deprecated, because Google's pricing page still listed it when checked (2026-12-19). Recheck before submitting.

### Bugs
- **Property tests that could not fail.** In fast-check 5, `fc.assert` returns a promise. Without `await`, a failing property surfaced only as an "unhandled rejection" after Vitest had already marked the test as passed (the run still exited 1, but the report said "5 passed"). Found it by deliberately breaking the engine (adding 1 cent of fake saving per step) to check the tests catch it. Fixed by making each property test `async` and awaiting `fc.assert`.
- **Routing with every request easy left an empty segment.** Once the tests could fail, one did: with `easyShare: 1`, routing produced a split of 0% on the main model and 100% on the small one, and the reason said "keep the rest on" a model that got no requests. The cost was right (empty segments are skipped), but the plan and its text weren't. Routing now moves the whole line to the small model in that case and says so.

## 2026-12-22

### Decisions
- **The plain-English intake runs on a free model (Groq, `openai/gpt-oss-120b`), not Claude Haiku 5.5.** The app is a free tool, and a free plan means no card, no spend to cap and no bill if someone scripts the endpoint. Groq was picked over Google's free Gemini tier because Google's pricing page says free-tier content is "used to improve our products", which is wrong for visitors' workload details, while Groq's data page says it does not retain inference inputs by default. gpt-oss-120b supports strict JSON-schema output on Groq (checked on console.groq.com/docs/structured-outputs, 2026-12-22), so the answer always has the right shape. `INTAKE_MODEL` can switch it to gpt-oss-20b.
- **A daily call cap replaces the dollar spend cap.** With no spend, the risk becomes using up the free plan's daily token quota, after which every visitor gets a provider error. `/api/intake` counts calls for all visitors in the `rate_limits` table and stops at `INTAKE_DAILY_LIMIT` (default 150), well below the quota; each visitor is also limited to 8 calls an hour. Rejected requests are not counted against the shared cap.
- **The model returns null for anything the description doesn't say, and lists what it estimated from vague clues.** Akiba fills nulls with defaults and marks both kinds as "estimated" on the line card until the user edits them, so a guess is never shown as a fact.
- **An unknown model name never reaches the engine.** The schema restricts `modelId` to catalog ids, and the server checks again: an unmatched model becomes a stand-in with a note asking the user to pick. Numbers are clamped to the form's limits, and a share given as 60 is read as 60%.
- **No transactional email (decided today).** Email providers deliver to arbitrary addresses only from a verified domain, and buying one for a take-home wasn't worth it. The lead form saves the report and the lead together and shows the report link on screen; the gap is disclosed in the README.
- **Leads store the server's numbers, not the browser's.** `/api/leads` saves the workload as a report first, runs the engine on the server, and stores current spend and monthly savings on the lead, so Meterline can sort leads by size without trusting anything the browser sent.

## 2026-12-24

### Prices re-checked
- **Claude Opus 5.6 and Sonnet 5.6 came out on 21 December, two days after the catalog was written.** Anthropic's docs now file Opus 5.5 and Sonnet 5.5 under legacy models. Same prices ($4 / $20 and $2 / $10), so no saved number changes, but Akiba never recommends a legacy model, so leaving the old pair in place would have meant recommending models their own provider is retiring. The 5.6 pair is now in the catalog and the tier table, and 5.5 is accepted as input only.
- **Both new models score "frontier"** (Intelligence Index 65 and 59). Sonnet 5.5 was "strong" at 52. In practice, "must stay frontier" lines now have a $2 / $10 option from Anthropic.
- **The other five providers' list prices were re-read the same day and had not moved.** Their rows keep the 19 December date because the caching and batch pages behind them were not all re-read.

### Decisions
- **The page is designed as a shop receipt.** Akiba is short for Akihabara, the Tokyo district of discount electronics shops, and the product goes through a bill line by line. The receipt shows the real engine result, stays on screen while you edit, and is also the share image.
- **Nothing is priced until the visitor confirms what the AI understood.** Until today the draft from the description box showed a monthly cost next to each line, but the brief says the fields must be reviewed "before any cost is calculated". There's now a review step with every estimate highlighted and no dollar figures.
- **Each suggested model says what you trade for the price:** whether it's rated above, below or level with today's model for that task, and whether you'd have to change provider. Models we don't rate (legacy and preview) say so instead of being called "unsuitable".
- **The lead form asks for a monthly spend band,** as the brief lists. It's optional and separate from the spend we calculate, because someone may enter only one of their workloads.
- **The page is rendered on the server with the example workload,** and saved lines replace it once the browser takes over. Before, the form waited for JavaScript behind a grey placeholder.
- **The footer says Meterline is fictional.** The lead form is real and public, so a stranger who finds it should know that nobody will call them.
- **Pictures first, sentences second.** The first version of the results explained every change in words. Now each line is a small flow diagram: today's model crossed out, what takes over, and a fork with ten dots when easy requests are routed. The one-sentence reason stays under it, screen readers get the same plan as text, and the step-by-step detail is still one click away.
- **The lever chart starts from the bill, not from zero.** Separate bars showed five savings. Now each bar begins where the last step ended, so you can see that nothing is counted twice.
- **The drawings under "How it works" use a real calculation.** The page runs the engine on one example bill when it's built, and a test fails if a price change makes any of the five steps stop saving on it.
- **Model logos are path data copied into the repo** from an MIT-licensed icon set (`assets/README.md`), so there is no icon package to ship and no request to another site. They belong to their owners.
- **Fifteen descriptions an hour per visitor instead of eight.** An office shares one IP, and the daily cap already protects the quota.

### Bugs
- **A nightly job over 5,000 calls was read as 30 requests a month.** The intake model counted runs, not items. Prompt v4 fixes the rule and the code now flags any count of 31 or less. Details in PROMPTS.md.
- **The third visitor in the same second got an error.** Groq's free plan limits tokens per minute for each model. A second model with its own limit now takes over, and "busy" no longer claims to be the daily limit.
- **The receipt was a cent out.** Each printed line was rounded on its own, so the lines came to $55.17 under a total of $55.16. The engine's own numbers were exact. `roundToTotal` now puts the leftover cent on the largest line, so what's printed adds up.
- **Server logs could contain what a visitor typed.** When Groq returned an error, the whole response was logged, and it can quote the answer built from the description. Only the status and error code are logged now, which matches what the FAQ promises.
- **A small bill read "$0 to $0 a month".** Headline figures were rounded to whole dollars. Under a dollar they now keep the cents.
- **The page scrolled sideways on phones.** One-column grids had no `minmax(0, 1fr)`, so a long model name stretched the page to 451px on a 375px screen.
- **A mistyped report link ended at a bare "404" with no way back.** Shared links are how Akiba spreads, so there's now a proper page that leads to the calculator. It still returns HTTP 200 with a `noindex` tag. Next.js has started streaming the page by the time the lookup fails, so the status can't change. Left as it is.

- **A bill that was already fine got a pass with its model crossed out.** The pass said "Keep it" and drew the swap anyway, one on top of the other. It now shows today's model with a tick, and the shared page leaves out the charts of a saving it just called too small.

### The shared report became a poster
- **The pass is at the top and the text is behind a button.** A shared link has to make sense to someone scrolling past it. The full plan is still on the page, because the person who makes the change needs it.
- **Yellow fills the page here and nowhere else.** Everywhere else it marks a saving. On a shared report the saving is the whole message, so ink takes over the marking (`on-yellow` in `globals.css`).
- **"A year from now" assumes flat usage.** It multiplies the monthly figures and says so under the title.

### Checks on the live site
- Lighthouse, mobile, on the finished site: performance 99, accessibility 100, best practices 100, SEO 100. Accessibility was 93 earlier in the evening, because the receipt's list had the wrong markup.
- Checked by script on the live site: a real description from start to shared report, the lead form, a bill too small to improve, a phone-sized screen, keyboard only, dark mode and reduced motion. No console errors.
- One test lead ("Akiba QA test") and a few test reports from these checks are in the database.

## 2026-12-24: what the interviews changed

Two people ran their own projects through Akiba this evening ([CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md)). What changed, and what each change assumes:

- **Agents never get a batch saving.** A nightly agent run can wait until morning, but each of its steps needs the answer to the one before it, so it can't be sent as one batch. The rule is in the engine and not only in the prompt, so it also holds for lines typed into the form. A line marked "already batching" keeps its discount, because that team knows better than we do.
- **"Already efficient" is about the price only.** When the whole bill has less than $50 a month to save, the receipt and the cards keep today's model. If that model is rated below the quality bar, the card says so in a separate sentence.
- **A token count found in the visitor's own text is theirs.** The AI had listed two typed numbers as its own estimates. Code now compares token counts with the numbers in the description ("6,000", "6k", "2 lakh"). Request counts are left out, because they usually need converting from a day to a month.
- **Resent chat history counts as about half of the input.** That is a guess. The real share grows with the length of the conversation, so it is always highlighted for the visitor to check.
- **A free or self-hosted model has nothing to save,** and the review note now says so. Akiba still prices the stand-in if the visitor carries on.
- **The report email exists now, switched off.** On 22 December I left it out because Resend only delivers to strangers from a verified domain. That is still true, but the brief asks for the feature, so the code is there and tested with a fake Resend: set `RESEND_API_KEY` and `EMAIL_FROM` and it sends. It has never sent a real email. The per-visitor limit of 5 leads an hour also limits how much mail one person could trigger.
