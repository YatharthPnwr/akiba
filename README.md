# Akiba

**What should your LLM bill be?** Akiba is a free tool for founders and engineers who pay for LLM APIs. Describe what you run in plain English, and it shows what you spend today, which cheaper models would still do the job, and what caching, batch pricing, routing and a volume discount would save. Every report gets its own link, so you can send it to whoever pays the bill.

**Try it: [akiba-livid.vercel.app](https://akiba-livid.vercel.app)** · **[Watch the 80-second demo](https://akiba-livid.vercel.app/demo.mp4)** ([file in this repo](public/demo.mp4))

[![Akiba's home page: a box to describe your usage, next to a receipt where the old model is crossed out and a cheaper one takes its place](docs/screenshots/landing.png)](https://akiba-livid.vercel.app)

| Check what it understood | See the plan |
| --- | --- |
| ![The review step, with estimated values highlighted and nothing priced yet](docs/screenshots/review.png) | ![The results: the yearly saving, a bill that shrinks step by step, and today's model crossed out next to its replacement](docs/screenshots/results.png) |
| **Share the report** | **What the link looks like when posted** |
| ![A public report: a pass hanging on a lanyard between the crossed-out models and the new ones, with charts below and no personal details](docs/screenshots/report.png) | ![The link preview image: the models that go, the ones that replace them, 96% off, and the pass with the yearly saving](docs/screenshots/share-image.png) |

![The charts on a shared report: the bill step by step, a hundred squares for every $100, the saving over a year, and the same job on other models](docs/screenshots/report-charts.png)

![How it works: five drawings, cheaper model, routing, caching, batch and the 20% commit, over one bill that falls from $3,200 to $503](docs/screenshots/how-it-works.png)

## Quick start

You need Node 22 and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/YatharthPnwr/akiba.git
cd akiba
pnpm install
pnpm dev                       # http://localhost:3000
pnpm test                      # no keys or network needed
pnpm lint && pnpm typecheck
```

The form and the whole cost engine work with no setup. Two features need a key or a database, and each says so on the page when it's missing: describing your usage in words, and saving a report.

### Environment variables

Put these in `.env.local`. Nothing secret reaches the browser.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `GROQ_API_KEY` | Reading descriptions | A free key from [console.groq.com](https://console.groq.com) |
| `DATABASE_URL` | Saving reports and leads, rate limits | Neon Postgres, pooled connection |
| `DATABASE_URL_UNPOOLED` | `pnpm db:migrate` | Direct connection |
| `IP_HASH_SALT` | Rate limits | Any long random string. IPs are only stored hashed |
| `RESEND_API_KEY` | Emailing the report link | Optional, from [resend.com](https://resend.com). Without it no email is sent |
| `EMAIL_FROM` | Emailing the report link | Optional. A sender on a domain verified with Resend, such as `Akiba <reports@example.com>` |
| `APP_URL` | Link previews, links in emails | Only for a custom domain |
| `INTAKE_ENABLED` | Optional | `false` turns the AI off. The form still does everything |
| `INTAKE_DAILY_LIMIT` | Optional | Descriptions a day for all visitors together. Default 150 |
| `INTAKE_MODEL` | Optional | Default `openai/gpt-oss-120b` |

### Deploy

1. Import the repo into Vercel. It needs no build settings.
2. Add Neon Postgres from Vercel's Storage tab, which sets both database variables.
3. Add `GROQ_API_KEY` and `IP_HASH_SALT`.
4. Copy the database variables into `.env.local` and run `pnpm db:migrate` once to create the tables.
5. Push to `main`. Vercel deploys it, and [CI](.github/workflows/ci.yml) runs lint, types and tests.

## Decisions

**1. Nothing is priced until you've checked what the AI understood.** That's an extra click before the first number, which costs some visitors. But a wrong guess becomes a wrong bill, and it does happen: on the last day the AI read "every night we summarise 5,000 sales calls" as 30 requests a month. Estimates are highlighted, and there are no dollar figures until you confirm.

**2. The cost engine runs twice, in the browser and on the server.** The browser gives an answer on every keystroke. When you save, the server ignores your browser's totals and works them out again, so nobody can share a report with invented savings. The price is that our whole model catalog ships to the browser.

**3. Four plans for every line, instead of one fixed sequence.** The obvious design is to switch to the cheapest model, then route, cache and batch. That isn't always cheapest: the switch can land you with a provider that has no suitable small model to route to. So the engine prices staying, switching, routing, and both, and keeps the winner. It's more code to test, and that's why the [property tests](src/lib/engine/properties.test.ts) exist.

**4. Caching savings depend on your traffic.** A flat 90% hit rate would have made a better headline for everyone. But at 1,000 requests a month there are 43 minutes between requests, and Anthropic's cache lasts five, so caching would cost more than it saves. Akiba works out the hit rate from your volume. Three of the six providers don't publish how long a cache lasts, so for those I had to [assume it](DEVLOG.md).

**5. A free Groq model reads the descriptions, not Claude Haiku.** I planned on Haiku 5.5, a much stronger model. On a free plan there's no card behind the key, so nobody can run up a bill. The price is weaker answers and a daily limit. That's acceptable because you review every field, and the form works without the AI. I skipped Google's free tier because Google says it uses that content to improve its products.

## Known gaps

- **The report email is built but switched off.** The brief asks for an email with a link to the report. The code sends one through Resend once `RESEND_API_KEY` and `EMAIL_FROM` are set. The live site has neither, because Resend only delivers to strangers from a domain you've verified, and I don't have one. So the page shows the link after you submit the form, and says it isn't emailed. Price alerts are recorded with the lead but not sent, for the same reason.
- **The three conversations were in writing, not calls.** Only one of the three pays an API bill every month, and none has a bill big enough for Meterline. [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) says what they changed in the product and what they couldn't tell me.
- **Asked for and not built:** uptime and rate limits next to the price, rupee prices, Meta's models, and a "my data can't leave my machines" choice.
- **Model ratings come from public benchmarks,** not from running your prompts. Each suggestion says what you'd give up, but test it on your own work before switching.

## Everything else

| | |
| --- | --- |
| How it works | [ARCHITECTURE.md](ARCHITECTURE.md) · [PROMPTS.md](PROMPTS.md) · [TESTS.md](TESTS.md) |
| Where the numbers come from | [PRICING_SOURCES.md](PRICING_SOURCES.md) · [MODEL_TIERS.md](MODEL_TIERS.md) |
| The business side | [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [METRICS.md](METRICS.md) · [LANDING_COPY.md](LANDING_COPY.md) |
| How it was built | [BUILD_LOG.md](BUILD_LOG.md) · [DEVLOG.md](DEVLOG.md) · [RETRO.md](RETRO.md) |

This is a take-home project. Meterline, the company Akiba is built for, is fictional.
