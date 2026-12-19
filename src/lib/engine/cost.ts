import type { ModelPrice } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "./types";

/**
 * Share of cacheable prefixes that are actually served from cache.
 * Assumption: steady production traffic keeps caches warm most of the time,
 * but TTLs expire and the first request after a deploy always misses.
 * Documented in DEVLOG.md; kept as a constant so tests can pin it.
 */
export const DEFAULT_CACHE_HIT_RATE = 0.9;

export interface PricingOptions {
  /** Price the repeated prefix with the model's cache pricing. */
  useCache: boolean;
  /** Price the deferrable share with the model's batch discount. */
  useBatch: boolean;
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
 * Monthly cost in USD of running `line` on `model`.
 *
 * Per request, the input splits into a repeated prefix (P tokens) and the
 * rest. With caching on, the prefix costs `hit * read + miss * write`
 * per token; otherwise everything is billed at the input price.
 * Deferrable requests sent through batch get the batch discount; whether
 * the cached-prefix price survives inside a batch follows the provider's
 * documented `stacksWithCache` rule.
 */
export function monthlyCost(
  line: WorkloadLine,
  model: ModelPrice,
  options: PricingOptions,
): number {
  const hitRate = options.cacheHitRate ?? DEFAULT_CACHE_HIT_RATE;
  const cache = options.useCache && canCache(line, model) ? model.cache : null;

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
  const batchShare = batch ? line.deferrableShare : 0;
  let batchRequestCost = syncRequestCost;
  if (batch) {
    const batchInput = batch.stacksWithCache ? cachedInputCost : plainInputCost;
    batchRequestCost = (batchInput + outputCost) * (1 - batch.discount);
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
