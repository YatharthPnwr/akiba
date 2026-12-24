# Pricing sources

Every price used by Akiba's cost engine, with the official page it came from and the date it was checked.
All prices are USD per 1M tokens at standard (synchronous) list price.

This file is generated from `src/lib/pricing/catalog.ts` by `pnpm pricing:docs`, and a test fails if the two ever disagree.

## OpenAI

- GPT-6.3 Astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $10 / read $0.4 per 1M tokens (automatic, minimum prefix 1,024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Cache lifetime: 30 minutes without use, as documented — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prices apply to prompts up to 272,000 input tokens
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens (automatic, minimum prefix 1,024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Cache lifetime: 30 minutes without use, as documented — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prices apply to prompts up to 272,000 input tokens
- GPT-6 Luna: input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens (automatic, minimum prefix 1,024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Cache lifetime: 30 minutes without use, as documented — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prices apply to prompts up to 272,000 input tokens
- GPT-4o (legacy, accepted as input only): input $2.5 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $2.5 / read $1.25 per 1M tokens (automatic, minimum prefix 1,024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Cache lifetime: 30 minutes without use, as documented — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; does not stack with cache pricing — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Note: Minimum cacheable length for pre-GPT-5.6 models is not published as one number; Akiba assumes 1,024 tokens. The batch table shows no cached rate for this model.
- GPT-4o mini (legacy, accepted as input only): input $0.15 / output $0.6 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $0.15 / read $0.075 per 1M tokens (automatic, minimum prefix 1,024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Cache lifetime: 30 minutes without use, as documented — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; does not stack with cache pricing — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Note: Minimum cacheable length assumed 1,024 tokens (not published for pre-GPT-5.6 models). No batch cached rate shown.
- GPT-5.4 mini (legacy, accepted as input only): input $0.75 / output $4.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $0.75 / read $0.075 per 1M tokens (automatic, minimum prefix 1,024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Cache lifetime: 30 minutes without use, as documented — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prices apply to prompts up to 272,000 input tokens
  - Note: Minimum cacheable length assumed 1,024 tokens (not published for pre-GPT-5.6 models).

## Anthropic

- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $10 / read $0.2 per 1M tokens (opt-in, minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Opus 5.6: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $5 / read $0.2 per 1M tokens (opt-in, minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Sonnet 5.6: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens (opt-in, minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Haiku 5.5: input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens (opt-in, minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prices apply to prompts up to 100,000 input tokens
  - Note: Prompts over 100,000 input tokens are billed at $0.50 input / $2.50 output.
- Claude Opus 5.5 (legacy, accepted as input only): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $5 / read $0.2 per 1M tokens (opt-in, minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Sonnet 5.5 (legacy, accepted as input only): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens (opt-in, minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Sonnet 4.6 (legacy, accepted as input only): input $3 / output $15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $3.75 / read $0.3 per 1M tokens (opt-in, minimum prefix 1,024 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Haiku 4.5 (legacy, accepted as input only): input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
  - Prompt caching: write $1.25 / read $0.1 per 1M tokens (opt-in, minimum prefix 4,096 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-24
  - Cache lifetime: 5 minutes without use, as documented — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24

## Google (Gemini)

- Gemini Carbon: input $4 / output $20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Prompt caching: write $4 / read $0.2 per 1M tokens (automatic, minimum prefix 4,096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-19
  - Cache lifetime: 5 minutes without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://aistudio.google.com/docs/caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Note: Implicit caching only. From 12 Jan 2027, cache writes on Gemini 4 models cost 1.25x input.
- Gemini Helium: input $1.5 / output $7.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Prompt caching: write $1.5 / read $0.075 per 1M tokens (automatic, minimum prefix 4,096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-19
  - Cache lifetime: 5 minutes without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://aistudio.google.com/docs/caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Note: Implicit caching only. From 12 Jan 2027, cache writes on Gemini 4 models cost 1.25x input.
- Gemini 3.8 Flash: input $0.75 / output $3.75 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Prompt caching: write $0.75 / read $0.075 per 1M tokens (automatic, minimum prefix 4,096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-19
  - Cache lifetime: 5 minutes without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://aistudio.google.com/docs/caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Note: Prices valid through 31 Dec 2026. From 1 Jan 2027: $1.50 input / $7.50 output / $0.15 cached.
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Prompt caching: write $0.3 / read $0.03 per 1M tokens (automatic, minimum prefix 4,096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-19
  - Cache lifetime: 5 minutes without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://aistudio.google.com/docs/caching — checked 2026-12-20
  - Batch: 50% off input and output; stacks with cache pricing — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Note: Implicit-caching minimum of 4,096 tokens is stated for Gemini 4 and 3.x models; Akiba applies it here too.

## Mistral

- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
  - Prompt caching: write $0.7 / read $0.07 per 1M tokens (opt-in, minimum prefix 64 tokens) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-19
  - Cache lifetime: 5 minutes without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; does not stack with cache pricing — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-19
  - Note: The FAQ on mistral.ai/pricing quotes $0.5 / $1.5 for Mistral Large; Akiba uses the docs pricing table ($0.7 / $2.1).
- Mistral Small 4: input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
  - Prompt caching: write $0.15 / read $0.015 per 1M tokens (opt-in, minimum prefix 64 tokens) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-19
  - Cache lifetime: 5 minutes without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; does not stack with cache pricing — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-19
  - Note: No cached price on the pricing table; the caching docs say cached tokens default to 10% of input.
- Ministral 3 (3B): input $0.1 / output $0.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
  - Prompt caching: write $0.1 / read $0.01 per 1M tokens (opt-in, minimum prefix 64 tokens) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-19
  - Cache lifetime: 5 minutes without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; does not stack with cache pricing — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-19
  - Note: No cached price on the pricing table; the caching docs say cached tokens default to 10% of input.

## DeepSeek

- DeepSeek V4 Pro: input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
  - Prompt caching: write $1.32 / read $0.044 per 1M tokens (automatic, minimum prefix not published) — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-19
  - Cache lifetime: 1 hour without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-20
  - Batch: no batch discount published
  - Note: Peak-hour prices. Off-peak (outside 01:00-04:00 and 06:00-10:00 UTC on weekdays) is half price; Akiba uses peak to avoid overstating savings. No batch API listed.
- DeepSeek V4.1 Flash: input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
  - Prompt caching: write $0.3 / read $0.006 per 1M tokens (automatic, minimum prefix not published) — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-19
  - Cache lifetime: 1 hour without use, assumed (no fixed lifetime published; see DEVLOG.md) — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-20
  - Batch: no batch discount published
  - Note: DeepSeek lists only two models, so there is no separate mid-tier. Peak-hour prices; off-peak is half.

## Groq (open-weight models)

- GPT OSS 120B (on Groq): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19
  - Prompt caching: write $0.33 / read $0.165 per 1M tokens (automatic, minimum prefix not published) — https://console.groq.com/docs/prompt-caching — checked 2026-12-19
  - Cache lifetime: 2 hours without use, as documented — https://console.groq.com/docs/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; does not stack with cache pricing — https://console.groq.com/docs/batch — checked 2026-12-19
  - Note: Open-weight model. Llama models on Groq are listed as 'Contact sales' with no public price, so they are not in the catalog.
- Qwen3.8 27B (on Groq) (preview, accepted as input only): input $0.8 / output $4 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19
  - Prompt caching: not offered for this model
  - Batch: no batch discount published
  - Note: Preview model; Groq lists no caching or batch support for it.
- GPT OSS 20B (on Groq): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19
  - Prompt caching: write $0.17 / read $0.085 per 1M tokens (automatic, minimum prefix not published) — https://console.groq.com/docs/prompt-caching — checked 2026-12-19
  - Cache lifetime: 2 hours without use, as documented — https://console.groq.com/docs/prompt-caching — checked 2026-12-20
  - Batch: 50% off input and output; does not stack with cache pricing — https://console.groq.com/docs/batch — checked 2026-12-19
