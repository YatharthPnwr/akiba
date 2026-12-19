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
