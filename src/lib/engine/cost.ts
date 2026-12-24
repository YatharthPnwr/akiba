import type { ModelPrice } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "./types";

/** Minutes in a 30-day month. */
export const MINUTES_PER_MONTH = 43_200;

/**
 * Ceiling on the hit rate. Even with heavy traffic, deploys, cache evictions
 * and quiet hours cause some misses, so Akiba never assumes more than this.
 */
export const MAX_CACHE_HIT_RATE = 0.95;

/**
 * Share of requests whose repeated prefix is served from cache.
 *
 * A cache entry dies after `lifetimeMinutes` without use, and each hit resets
 * the clock, so a request hits if the previous one arrived within the
 * lifetime. Treating requests as random arrivals (a Poisson process) with an
 * average gap of MINUTES_PER_MONTH / requests, that probability is
 * 1 - e^(-lifetime / gap). It is about 63% when the gap equals the lifetime
 * and close to 0 when requests are far apart. Assumes the line's requests
 * share one prefix and arrive evenly over the month; see DEVLOG.md.
 */
export function cacheHitRate(requestsPerMonth: number, lifetimeMinutes: number): number {
  if (requestsPerMonth <= 0 || lifetimeMinutes <= 0) return 0;
  const gapMinutes = MINUTES_PER_MONTH / requestsPerMonth;
  return Math.min(MAX_CACHE_HIT_RATE, 1 - Math.exp(-lifetimeMinutes / gapMinutes));
}

export interface PricingOptions {
  /** Price the repeated prefix with the model's cache pricing. */
  useCache: boolean;
  /** Price the deferrable share with the model's batch discount. */
  useBatch: boolean;
  /** Override the traffic-based hit rate (used by tests with hand-worked numbers). */
  cacheHitRate?: number;
}

const PER_MILLION = 1_000_000;

/** True if this line's repeated prefix is long enough to cache on `model`. */
export function canCache(line: WorkloadLine, model: ModelPrice): boolean {
  if (!model.cache || line.cachedPrefixShare <= 0) return false;
  const prefixTokens = line.inputTokens * line.cachedPrefixShare;
  const min = model.cache.minPrefixTokens;
  return min === null || prefixTokens >= min;
}

/**
 * Share of requests that could go through a batch API. None for an agent: each
 * step needs the answer to the one before it, so even a nightly run can't be
 * sent as one batch. If the team says it already batches, we take its word.
 */
export function batchableShare(line: WorkloadLine): number {
  return line.taskType === "agentic" && !line.alreadyBatching ? 0 : line.deferrableShare;
}

/**
 * Monthly cost in USD of running `line` on `model`.
 *
 * Per request, the input splits into a repeated prefix (P tokens) and the
 * rest. With caching on, the prefix costs `hit * read + miss * write`
 * per token, with the hit rate from `cacheHitRate`; otherwise everything is
 * billed at the input price.
 * Deferrable requests sent through batch get the batch discount; whether
 * the cached-prefix price survives inside a batch follows the provider's
 * documented `stacksWithCache` rule.
 */
export function monthlyCost(
  line: WorkloadLine,
  model: ModelPrice,
  options: PricingOptions,
): number {
  const cache = options.useCache && canCache(line, model) ? model.cache : null;
  const hitRate = cache
    ? (options.cacheHitRate ?? cacheHitRate(line.requestsPerMonth, cache.lifetime.minutes))
    : 0;

  const input = line.inputTokens;
  const output = line.outputTokens;
  const outputCost = output * model.outputPerM;
  const plainInputCost = input * model.inputPerM;

  let cachedInputCost = plainInputCost;
  if (cache) {
    const prefix = input * line.cachedPrefixShare;
    const prefixPricePerToken =
      hitRate * cache.readPerM + (1 - hitRate) * cache.writePerM;
    cachedInputCost = (input - prefix) * model.inputPerM + prefix * prefixPricePerToken;
  }

  const syncRequestCost = cachedInputCost + outputCost;

  const batch = options.useBatch ? model.batch : null;
  const batchShare = batch ? batchableShare(line) : 0;
  let batchRequestCost = syncRequestCost;
  if (batch) {
    const batchInput = batch.stacksWithCache ? cachedInputCost : plainInputCost;
    batchRequestCost = (batchInput + outputCost) * (1 - batch.discount);
    // Where batch drops the cache price, a deferrable request could cost less
    // sent normally with its cached prefix; a sensible team would do that.
    batchRequestCost = Math.min(batchRequestCost, syncRequestCost);
  }

  const perRequest =
    (1 - batchShare) * syncRequestCost + batchShare * batchRequestCost;
  return (line.requestsPerMonth * perRequest) / PER_MILLION;
}

/** What the line costs today, counting the levers it already uses. */
export function currentMonthlyCost(line: WorkloadLine, model: ModelPrice): number {
  return monthlyCost(line, model, {
    useCache: line.alreadyCaching,
    useBatch: line.alreadyBatching,
  });
}
