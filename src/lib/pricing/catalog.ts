/**
 * Price catalog for every model Akiba can recommend or accept as "current".
 *
 * Every number here was read from the provider's official pricing or docs
 * page on `checkedOn`. PRICING_SOURCES.md is generated from this file
 * (`pnpm pricing:docs`), so the docs and the engine can't drift apart.
 *
 * Units: USD per 1M tokens. List (standard, synchronous) prices only.
 * This file must stay dependency-free: the docs script loads it directly.
 */

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

/** Where the model sits in its provider's line-up. */
export type ModelSize = "flagship" | "mid" | "small";

export interface CachePricing {
  /** Price per 1M input tokens served from cache. */
  readPerM: number;
  /**
   * Price per 1M tokens when a prefix is written to cache (a cache miss on a
   * cacheable prefix). Equal to the input price when the provider charges no
   * write premium.
   */
  writePerM: number;
  /** Shortest prefix (tokens) that can be cached; null if not published. */
  minPrefixTokens: number | null;
  /** True if caching happens without any request changes. */
  automatic: boolean;
  /** How long an unused cache entry lives. Drives the cache hit rate. */
  lifetime: CacheLifetime;
  sourceUrl: string;
}

export interface CacheLifetime {
  /** Minutes a cache entry survives without being used; each hit resets it. */
  minutes: number;
  /** False when the provider publishes no fixed lifetime and Akiba assumes one. */
  documented: boolean;
  checkedOn: string;
}

export interface BatchPricing {
  /** Fraction taken off list price, e.g. 0.5 for 50% off. */
  discount: number;
  /** Whether cached-input pricing still applies inside batch requests. */
  stacksWithCache: boolean;
  sourceUrl: string;
}

export interface ModelPrice {
  /** Stable Akiba id, used in saved reports and the intake schema. */
  id: string;
  provider: ProviderId;
  /** Display name as the provider writes it. */
  name: string;
  size: ModelSize;
  /** Older model still widely used; accepted as input, never recommended. */
  legacy?: boolean;
  /** Provider labels it preview; accepted as input, never recommended. */
  preview?: boolean;
  inputPerM: number;
  outputPerM: number;
  cache: CachePricing | null;
  batch: BatchPricing | null;
  /** Prices above apply only to prompts up to this many input tokens. */
  priceValidUpToInputTokens?: number;
  sourceUrl: string;
  checkedOn: string;
  /** Anything a reader of PRICING_SOURCES.md should know about this row. */
  notes?: string;
}

export const PROVIDER_NAMES: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight models)",
};

const CHECKED = "2026-12-19";
/** Re-read after Claude Opus 5.6 and Sonnet 5.6 came out on 21 Dec. */
const ANTHROPIC_CHECKED = "2026-12-24";
const LIFETIME_CHECKED = "2026-12-20";

/**
 * Cache lifetimes, read from each provider's caching docs on LIFETIME_CHECKED.
 * Where a provider gives no fixed number, the value is an assumption, chosen
 * low so caching savings are not overstated. DEVLOG.md (2026-12-20) quotes
 * the docs and explains each choice.
 */
const LIFETIME = {
  /** GPT-5.6 and later: "30m" default; "A 30-minute read refreshes coverage". */
  openaiCurrent: { minutes: 30, documented: true, checkedOn: LIFETIME_CHECKED },
  /** Earlier models, default 24h retention: "typically ... around 30 minutes". */
  openaiOlder: { minutes: 30, documented: true, checkedOn: LIFETIME_CHECKED },
  /** "By default, the cache has a 5-minute lifetime ... refreshed ... each time". */
  anthropic: { minutes: 5, documented: true, checkedOn: LIFETIME_CHECKED },
  /** Implicit caching is "best-effort" with no guaranteed window: assume 5 min. */
  google: { minutes: 5, documented: false, checkedOn: LIFETIME_CHECKED },
  /** Not stated: assume 5 min. */
  mistral: { minutes: 5, documented: false, checkedOn: LIFETIME_CHECKED },
  /** "usually within a few hours to a few days": assume 60 min. */
  deepseek: { minutes: 60, documented: false, checkedOn: LIFETIME_CHECKED },
  /** "expires after 2 hours without use". */
  groq: { minutes: 120, documented: true, checkedOn: LIFETIME_CHECKED },
} as const satisfies Record<string, CacheLifetime>;

const OPENAI_PRICING = "https://developers.openai.com/api/docs/pricing";
const OPENAI_CACHE = "https://developers.openai.com/api/docs/guides/prompt-caching";
const ANTHROPIC_PRICING = "https://platform.claude.com/docs/en/about-claude/pricing";
const ANTHROPIC_CACHE =
  "https://platform.claude.com/docs/en/build-with-claude/prompt-caching";
const GOOGLE_PRICING = "https://aistudio.google.com/docs/pricing";
const GOOGLE_CACHE = "https://aistudio.google.com/docs/caching";
const MISTRAL_PRICING = "https://docs.mistral.ai/inference/pricing";
const MISTRAL_CACHE =
  "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching";
const MISTRAL_BATCH = "https://docs.mistral.ai/capabilities/batch/";
const DEEPSEEK_PRICING = "https://api-docs.deepseek.com/quick_start/pricing";
const DEEPSEEK_CACHE = "https://api-docs.deepseek.com/guides/kv_cache";
const GROQ_PRICING = "https://console.groq.com/docs/models";
const GROQ_CACHE = "https://console.groq.com/docs/prompt-caching";
const GROQ_BATCH = "https://console.groq.com/docs/batch";

/** OpenAI: batch is half price on input, output and cached input. */
const openaiBatch: BatchPricing = {
  discount: 0.5,
  stacksWithCache: true,
  sourceUrl: OPENAI_PRICING,
};

/** Anthropic: 50% batch discount, and cache multipliers stack with it. */
const anthropicBatch: BatchPricing = {
  discount: 0.5,
  stacksWithCache: true,
  sourceUrl: ANTHROPIC_PRICING,
};

/** Google: "Batch API (50% cost reduction)", batch caching is half too. */
const googleBatch: BatchPricing = {
  discount: 0.5,
  stacksWithCache: true,
  sourceUrl: GOOGLE_PRICING,
};

/** Mistral: 50% batch discount; nothing says it combines with caching. */
const mistralBatch: BatchPricing = {
  discount: 0.5,
  stacksWithCache: false,
  sourceUrl: MISTRAL_BATCH,
};

/** Groq: 50% batch discount that explicitly does not stack with caching. */
const groqBatch: BatchPricing = {
  discount: 0.5,
  stacksWithCache: false,
  sourceUrl: GROQ_BATCH,
};

export const CATALOG: readonly ModelPrice[] = [
  // ---------------------------------------------------------------- OpenAI
  {
    id: "openai/gpt-6.3-astra",
    provider: "openai",
    name: "GPT-6.3 Astra",
    size: "flagship",
    inputPerM: 8,
    outputPerM: 40,
    cache: {
      readPerM: 0.4,
      writePerM: 10, // 1.25x input for GPT-5.6 and later
      minPrefixTokens: 1024,
      automatic: true,
      lifetime: LIFETIME.openaiCurrent,
      sourceUrl: OPENAI_CACHE,
    },
    batch: openaiBatch,
    priceValidUpToInputTokens: 272_000,
    sourceUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    size: "mid",
    inputPerM: 2,
    outputPerM: 10,
    cache: {
      readPerM: 0.1,
      writePerM: 2.5,
      minPrefixTokens: 1024,
      automatic: true,
      lifetime: LIFETIME.openaiCurrent,
      sourceUrl: OPENAI_CACHE,
    },
    batch: openaiBatch,
    priceValidUpToInputTokens: 272_000,
    sourceUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cache: {
      readPerM: 0.01,
      writePerM: 0.125,
      minPrefixTokens: 1024,
      automatic: true,
      lifetime: LIFETIME.openaiCurrent,
      sourceUrl: OPENAI_CACHE,
    },
    batch: openaiBatch,
    priceValidUpToInputTokens: 272_000,
    sourceUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
  },
  {
    id: "openai/gpt-4o",
    provider: "openai",
    name: "GPT-4o",
    size: "flagship",
    legacy: true,
    inputPerM: 2.5,
    outputPerM: 10,
    cache: {
      readPerM: 1.25,
      writePerM: 2.5, // no write charge before GPT-5.6
      minPrefixTokens: 1024,
      automatic: true,
      lifetime: LIFETIME.openaiOlder,
      sourceUrl: OPENAI_CACHE,
    },
    batch: { ...openaiBatch, stacksWithCache: false },
    sourceUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
    notes:
      "Minimum cacheable length for pre-GPT-5.6 models is not published as one number; Akiba assumes 1,024 tokens. The batch table shows no cached rate for this model.",
  },
  {
    id: "openai/gpt-4o-mini",
    provider: "openai",
    name: "GPT-4o mini",
    size: "small",
    legacy: true,
    inputPerM: 0.15,
    outputPerM: 0.6,
    cache: {
      readPerM: 0.075,
      writePerM: 0.15,
      minPrefixTokens: 1024,
      automatic: true,
      lifetime: LIFETIME.openaiOlder,
      sourceUrl: OPENAI_CACHE,
    },
    batch: { ...openaiBatch, stacksWithCache: false },
    sourceUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
    notes:
      "Minimum cacheable length assumed 1,024 tokens (not published for pre-GPT-5.6 models). No batch cached rate shown.",
  },
  {
    id: "openai/gpt-5.4-mini",
    provider: "openai",
    name: "GPT-5.4 mini",
    size: "small",
    legacy: true,
    inputPerM: 0.75,
    outputPerM: 4.5,
    cache: {
      readPerM: 0.075,
      writePerM: 0.75,
      minPrefixTokens: 1024,
      automatic: true,
      lifetime: LIFETIME.openaiOlder,
      sourceUrl: OPENAI_CACHE,
    },
    batch: openaiBatch,
    priceValidUpToInputTokens: 272_000,
    sourceUrl: OPENAI_PRICING,
    checkedOn: CHECKED,
    notes: "Minimum cacheable length assumed 1,024 tokens (not published for pre-GPT-5.6 models).",
  },

  // ------------------------------------------------------------- Anthropic
  {
    id: "anthropic/claude-fable-5-2",
    provider: "anthropic",
    name: "Claude Fable 5.2",
    size: "flagship",
    inputPerM: 8,
    outputPerM: 40,
    cache: {
      readPerM: 0.2,
      writePerM: 10, // 5-minute cache write
      minPrefixTokens: 512,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
  },
  {
    id: "anthropic/claude-opus-5-6",
    provider: "anthropic",
    name: "Claude Opus 5.6",
    size: "flagship",
    inputPerM: 4,
    outputPerM: 20,
    cache: {
      readPerM: 0.2,
      writePerM: 5,
      minPrefixTokens: 512,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
  },
  {
    id: "anthropic/claude-sonnet-5-6",
    provider: "anthropic",
    name: "Claude Sonnet 5.6",
    size: "mid",
    inputPerM: 2,
    outputPerM: 10,
    cache: {
      readPerM: 0.1,
      writePerM: 2.5,
      minPrefixTokens: 512,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
  },
  {
    id: "anthropic/claude-haiku-5-5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cache: {
      readPerM: 0.01,
      writePerM: 0.125,
      minPrefixTokens: 512,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    priceValidUpToInputTokens: 100_000,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
    notes:
      "Prompts over 100,000 input tokens are billed at $0.50 input / $2.50 output.",
  },
  {
    id: "anthropic/claude-opus-5-5",
    provider: "anthropic",
    name: "Claude Opus 5.5",
    size: "flagship",
    legacy: true,
    inputPerM: 4,
    outputPerM: 20,
    cache: {
      readPerM: 0.2,
      writePerM: 5,
      minPrefixTokens: 512,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
  },
  {
    id: "anthropic/claude-sonnet-5-5",
    provider: "anthropic",
    name: "Claude Sonnet 5.5",
    size: "mid",
    legacy: true,
    inputPerM: 2,
    outputPerM: 10,
    cache: {
      readPerM: 0.1,
      writePerM: 2.5,
      minPrefixTokens: 512,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
  },
  {
    id: "anthropic/claude-sonnet-4-6",
    provider: "anthropic",
    name: "Claude Sonnet 4.6",
    size: "mid",
    legacy: true,
    inputPerM: 3,
    outputPerM: 15,
    cache: {
      readPerM: 0.3,
      writePerM: 3.75,
      minPrefixTokens: 1024,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
  },
  {
    id: "anthropic/claude-haiku-4-5",
    provider: "anthropic",
    name: "Claude Haiku 4.5",
    size: "small",
    legacy: true,
    inputPerM: 1,
    outputPerM: 5,
    cache: {
      readPerM: 0.1,
      writePerM: 1.25,
      minPrefixTokens: 4096,
      automatic: false,
      lifetime: LIFETIME.anthropic,
      sourceUrl: ANTHROPIC_CACHE,
    },
    batch: anthropicBatch,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: ANTHROPIC_CHECKED,
  },

  // ---------------------------------------------------------------- Google
  {
    id: "google/gemini-4-carbon",
    provider: "google",
    name: "Gemini Carbon",
    size: "flagship",
    inputPerM: 4,
    outputPerM: 20,
    cache: {
      readPerM: 0.2,
      writePerM: 4, // implicit caching, no write surcharge today
      minPrefixTokens: 4096,
      automatic: true,
      lifetime: LIFETIME.google,
      sourceUrl: GOOGLE_CACHE,
    },
    batch: googleBatch,
    sourceUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
    notes:
      "Implicit caching only. From 12 Jan 2027, cache writes on Gemini 4 models cost 1.25x input.",
  },
  {
    id: "google/gemini-helium",
    provider: "google",
    name: "Gemini Helium",
    size: "mid",
    inputPerM: 1.5,
    outputPerM: 7.5,
    cache: {
      readPerM: 0.075,
      writePerM: 1.5,
      minPrefixTokens: 4096,
      automatic: true,
      lifetime: LIFETIME.google,
      sourceUrl: GOOGLE_CACHE,
    },
    batch: googleBatch,
    sourceUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
    notes:
      "Implicit caching only. From 12 Jan 2027, cache writes on Gemini 4 models cost 1.25x input.",
  },
  {
    id: "google/gemini-3.8-flash",
    provider: "google",
    name: "Gemini 3.8 Flash",
    size: "mid",
    inputPerM: 0.75,
    outputPerM: 3.75,
    cache: {
      readPerM: 0.075,
      writePerM: 0.75,
      minPrefixTokens: 4096,
      automatic: true,
      lifetime: LIFETIME.google,
      sourceUrl: GOOGLE_CACHE,
    },
    batch: googleBatch,
    sourceUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
    notes:
      "Prices valid through 31 Dec 2026. From 1 Jan 2027: $1.50 input / $7.50 output / $0.15 cached.",
  },
  {
    id: "google/gemini-3.5-flash-lite",
    provider: "google",
    name: "Gemini 3.5 Flash-Lite",
    size: "small",
    inputPerM: 0.3,
    outputPerM: 2.5,
    cache: {
      readPerM: 0.03,
      writePerM: 0.3,
      minPrefixTokens: 4096,
      automatic: true,
      lifetime: LIFETIME.google,
      sourceUrl: GOOGLE_CACHE,
    },
    batch: googleBatch,
    sourceUrl: GOOGLE_PRICING,
    checkedOn: CHECKED,
    notes:
      "Implicit-caching minimum of 4,096 tokens is stated for Gemini 4 and 3.x models; Akiba applies it here too.",
  },

  // --------------------------------------------------------------- Mistral
  {
    id: "mistral/mistral-large-4",
    provider: "mistral",
    name: "Mistral Large 4",
    size: "flagship",
    inputPerM: 0.7,
    outputPerM: 2.1,
    cache: {
      readPerM: 0.07,
      writePerM: 0.7,
      minPrefixTokens: 64,
      automatic: false,
      lifetime: LIFETIME.mistral,
      sourceUrl: MISTRAL_CACHE,
    },
    batch: mistralBatch,
    sourceUrl: MISTRAL_PRICING,
    checkedOn: CHECKED,
    notes:
      "The FAQ on mistral.ai/pricing quotes $0.5 / $1.5 for Mistral Large; Akiba uses the docs pricing table ($0.7 / $2.1).",
  },
  {
    id: "mistral/mistral-small-4",
    provider: "mistral",
    name: "Mistral Small 4",
    size: "mid",
    inputPerM: 0.15,
    outputPerM: 0.6,
    cache: {
      readPerM: 0.015, // docs: cached tokens billed at 10% unless listed
      writePerM: 0.15,
      minPrefixTokens: 64,
      automatic: false,
      lifetime: LIFETIME.mistral,
      sourceUrl: MISTRAL_CACHE,
    },
    batch: mistralBatch,
    sourceUrl: MISTRAL_PRICING,
    checkedOn: CHECKED,
    notes:
      "No cached price on the pricing table; the caching docs say cached tokens default to 10% of input.",
  },
  {
    id: "mistral/ministral-3-3b",
    provider: "mistral",
    name: "Ministral 3 (3B)",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.1,
    cache: {
      readPerM: 0.01,
      writePerM: 0.1,
      minPrefixTokens: 64,
      automatic: false,
      lifetime: LIFETIME.mistral,
      sourceUrl: MISTRAL_CACHE,
    },
    batch: mistralBatch,
    sourceUrl: MISTRAL_PRICING,
    checkedOn: CHECKED,
    notes:
      "No cached price on the pricing table; the caching docs say cached tokens default to 10% of input.",
  },

  // -------------------------------------------------------------- DeepSeek
  {
    id: "deepseek/deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro",
    size: "flagship",
    inputPerM: 1.32,
    outputPerM: 3.96,
    cache: {
      readPerM: 0.044,
      writePerM: 1.32,
      minPrefixTokens: null,
      automatic: true,
      lifetime: LIFETIME.deepseek,
      sourceUrl: DEEPSEEK_CACHE,
    },
    batch: null,
    sourceUrl: DEEPSEEK_PRICING,
    checkedOn: CHECKED,
    notes:
      "Peak-hour prices. Off-peak (outside 01:00-04:00 and 06:00-10:00 UTC on weekdays) is half price; Akiba uses peak to avoid overstating savings. No batch API listed.",
  },
  {
    id: "deepseek/deepseek-flash",
    provider: "deepseek",
    name: "DeepSeek V4.1 Flash",
    size: "small",
    inputPerM: 0.3,
    outputPerM: 1.2,
    cache: {
      readPerM: 0.006,
      writePerM: 0.3,
      minPrefixTokens: null,
      automatic: true,
      lifetime: LIFETIME.deepseek,
      sourceUrl: DEEPSEEK_CACHE,
    },
    batch: null,
    sourceUrl: DEEPSEEK_PRICING,
    checkedOn: CHECKED,
    notes:
      "DeepSeek lists only two models, so there is no separate mid-tier. Peak-hour prices; off-peak is half.",
  },

  // ------------------------------------------------- Groq (open-weight)
  {
    id: "groq/gpt-oss-120b",
    provider: "groq",
    name: "GPT OSS 120B (on Groq)",
    size: "flagship",
    inputPerM: 0.33,
    outputPerM: 0.71,
    cache: {
      readPerM: 0.165, // "50% discount for cached input tokens"
      writePerM: 0.33,
      minPrefixTokens: null,
      automatic: true,
      lifetime: LIFETIME.groq,
      sourceUrl: GROQ_CACHE,
    },
    batch: groqBatch,
    sourceUrl: GROQ_PRICING,
    checkedOn: CHECKED,
    notes:
      "Open-weight model. Llama models on Groq are listed as 'Contact sales' with no public price, so they are not in the catalog.",
  },
  {
    id: "groq/qwen3.8-27b",
    provider: "groq",
    name: "Qwen3.8 27B (on Groq)",
    size: "mid",
    preview: true,
    inputPerM: 0.8,
    outputPerM: 4,
    cache: null,
    batch: null,
    sourceUrl: GROQ_PRICING,
    checkedOn: CHECKED,
    notes: "Preview model; Groq lists no caching or batch support for it.",
  },
  {
    id: "groq/gpt-oss-20b",
    provider: "groq",
    name: "GPT OSS 20B (on Groq)",
    size: "small",
    inputPerM: 0.17,
    outputPerM: 0.36,
    cache: {
      readPerM: 0.085,
      writePerM: 0.17,
      minPrefixTokens: null,
      automatic: true,
      lifetime: LIFETIME.groq,
      sourceUrl: GROQ_CACHE,
    },
    batch: groqBatch,
    sourceUrl: GROQ_PRICING,
    checkedOn: CHECKED,
  },
];

export function getModel(id: string): ModelPrice {
  const model = CATALOG.find((m) => m.id === id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}
