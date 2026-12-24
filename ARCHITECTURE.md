# Architecture

Akiba is one Next.js app. The parts that must be right (prices, savings, validation) are plain TypeScript with tests. An LLM is used in one place, to turn a description into form fields.

## System

```mermaid
flowchart TB
  subgraph Browser
    BOX[Description box]
    REVIEW[Review step<br/>estimates highlighted, no prices]
    STORE[(localStorage)]
    ENGINE1[Cost engine]
    PAGE[Receipt, plan and chart]
  end

  subgraph Vercel["Vercel functions, iad1"]
    INTAKE[POST /api/intake]
    REPORTS[POST /api/reports]
    LEADS[POST /api/leads]
    ENGINE2[Cost engine<br/>same code]
    SHARE["/r/[slug] page and share image"]
  end

  GROQ[Groq<br/>gpt-oss-120b]
  DB[(Neon Postgres, iad1<br/>reports, leads, rate_limits)]
  RESEND[Resend<br/>off until a sender is set]

  BOX -->|text| INTAKE
  INTAKE -->|rate limit, daily cap| DB
  INTAKE -->|strict JSON schema| GROQ
  INTAKE -->|draft lines, checked by Zod| REVIEW
  BOX -.->|any failure| PAGE
  REVIEW -->|confirmed lines| STORE
  STORE --> ENGINE1 --> PAGE
  PAGE -->|lines only| REPORTS --> ENGINE2 --> DB
  PAGE -->|email and lines| LEADS --> ENGINE2
  LEADS -.->|report link| RESEND
  DB --> SHARE
```

## From a sentence to a report

1. **The visitor describes their usage.** `/api/intake` checks the kill switch, the length (2,000 characters), the per-visitor limit and the shared daily cap, in that order, cheapest first.
2. **The model fills in a fixed JSON shape.** It must return null for anything the text doesn't say, and list what it estimated. Model names are limited to our catalog.
3. **We check the answer again.** Zod validates the shape, numbers are clamped to the form's limits, unknown models are replaced with a note, and nulls get stated defaults. Every value we or the model guessed is marked.
4. **The visitor reviews it.** Estimates are highlighted and nothing is priced until they confirm. If any earlier step fails, they get a specific message and the form, which does everything the description box does.
5. **The engine prices it in the browser.** For each line it tries four plans (stay, switch model, route easy requests, or switch and route), applies caching, batch pricing and Meterline's 20% to each, and keeps the cheapest. Each saving is measured on what the step before left, so the savings add up exactly to the total.
6. **Saving sends only the lines.** The server runs the same engine and stores its own result, so nobody can share a report with made-up numbers. The report gets a random 12-character address. Leaving an email saves the report the same way, then stores the lead and sends the link through Resend. If sending is off or fails, the lead is kept and the page shows the link.
7. **The shared page is read-only.** It reads from `reports`, which has no email or company column. Those are in `leads`, and no page reads that table. It opens as a poster with the savings pass and charts, because that is what gets shared; the reasons and every step are behind "See the full plan".

## The lever order

Model switch, then routing, caching, batch, and Meterline's commit last. The model comes first because it decides every price after it: a caching saving on a model you're about to leave isn't real. Batch follows caching because some providers don't allow both, so the engine has to know what caching already saved. Agents never get a batch saving, because each of their steps waits for the one before it. The commit is a percentage of whatever is left, so it can only be last.

### The routing split we assume

Akiba can't see anyone's requests, so it assumes how many of them a small model could handle:

| Task | Easy requests |
| --- | --- |
| Classification and extraction | 60% |
| Summarisation | 40% |
| Chat, RAG | 30% |
| Code | 15% |
| Agents | 0% |

Tagging a ticket is mostly routine, while a wrong step early in an agent's run spoils everything after it. These are judgment calls, so the plan states the share it used and you can change it. If a description says something like "most questions are password resets", the intake suggests a share from that instead.

## Why this stack

- **Next.js on Vercel:** the API key stays on the server, the pages arrive as HTML, share images are built in, and it's one repo to deploy. A separate backend would have added work without solving a problem I had.
- **A pure engine with no network or database calls:** it runs in both places, answers as you type, and can be tested with 1,000 random workloads per rule in under a second.
- **Neon Postgres with Drizzle:** reports are JSON, leads are rows, and rate limits need an atomic counter. One database does all three.
- **Hand-made diagrams, chart and receipt:** they're HTML, CSS and small SVGs, so there's no chart library to download, and they render on the server for shared reports. The 3D badge loads only when you are near it and the page has finished loading.

## Keeping the LLM cheap and fast

| Risk | Limit |
| --- | --- |
| One visitor sending a lot | 15 descriptions an hour per IP (stored as a salted hash) |
| Many visitors, or a script | 150 calls a day for everyone, counted in Postgres |
| A very long input | 2,000 characters |
| A very long answer | 4,000 output tokens |
| A slow provider | 20-second timeout, then the form |
| Groq's own limit, about two descriptions a minute per model | A second model (`gpt-oss-20b`) with its own limit takes over, then the form |
| Anything else | `INTAKE_ENABLED=false` switches it off without a code change |

The model runs on Groq's free plan, so the bill is $0. If that key ever moved to a paid plan at today's list price ($0.33 in, $0.71 out per million tokens), 150 calls at their maximum size would cost about $0.60 a day, against the brief's limit of $5. When the cap is reached, visitors see "We've hit today's limit for reading descriptions" and the form still works.

In my tests on the live site, answers took 0.7 to 1.9 seconds. Low reasoning effort and a system prompt that never changes help with that.

## At 10,000 reports a day

That's one every nine seconds on average, and perhaps ten times that at a peak. The engine and the pages would cope. These would not:

1. **The free LLM plan.** If half the reports start from a description, that's 5,000 calls a day, or roughly $7 at list price. That's over the $5 limit, so the call counter becomes a dollar ledger that reserves the worst case before each call and settles it after. Identical descriptions would be answered from a cache, and `gpt-oss-20b` costs half as much, if it holds up on the test descriptions in PROMPTS.md.
2. **The shared rate-limit row.** Every description updates the same Postgres row, so requests would queue behind each other. I'd move the counters to Redis, where they also expire on their own.
3. **Storage.** A saved report takes about 2.9 KB, so 10,000 a day is 0.9 GB a month. The visitor's lines are only 0.5 KB of that. I'd store the lines with the price-list version and recalculate, which means keeping old price lists in the code.
4. **Bots.** Saving a report has only an IP limit today. I'd add a bot check before anything is written.
5. **Finding out.** I'd want alerts on the intake's failure rate, the daily cap and the database's response time. Right now I'd hear about a problem from a user.

Shared pages wouldn't change. A report never changes after it's saved, so it's cached for as long as Next.js allows and rarely touches the database.
