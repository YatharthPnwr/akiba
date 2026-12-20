import type { ModelPrice } from "@/lib/pricing/catalog";
import { currentMonthlyCost, monthlyCost } from "./cost";
import type { QualityRequirement, Tier, TierTable, WorkloadLine } from "./types";

/** Which tiers satisfy each quality requirement. */
export const ACCEPTED_TIERS: Record<QualityRequirement, readonly Tier[]> = {
  frontier: ["frontier"],
  good_enough: ["frontier", "strong"],
  cheapest: ["frontier", "strong", "workable"],
};

export interface Candidate {
  model: ModelPrice;
  tier: Tier;
  /** Cost with every lever this model supports switched on. */
  bestCaseMonthlyCost: number;
}

export function tierFor(tiers: TierTable, line: WorkloadLine, modelId: string): Tier {
  return tiers[line.taskType][modelId] ?? "unsuitable";
}

/**
 * Models that meet the line's quality requirement for its task type,
 * cheapest first. Legacy and preview models are never recommended.
 *
 * Candidates are ranked by their best-case cost (caching and batch on where
 * the line allows it), because those levers are applied later anyway and a
 * model with cheap cache reads can beat one with a lower list price. The
 * downgrade *saving* is measured separately, at today's settings, so no
 * lever's saving is counted twice.
 */
export function rankCandidates(
  line: WorkloadLine,
  catalog: readonly ModelPrice[],
  tiers: TierTable,
): Candidate[] {
  const accepted = ACCEPTED_TIERS[line.quality];
  return catalog
    .filter((m) => !m.legacy && !m.preview)
    .map((model) => ({ model, tier: tierFor(tiers, line, model.id) }))
    .filter(({ tier }) => accepted.includes(tier))
    .map(({ model, tier }) => ({
      model,
      tier,
      bestCaseMonthlyCost: monthlyCost(line, model, { useCache: true, useBatch: true }),
    }))
    .sort((a, b) => a.bestCaseMonthlyCost - b.bestCaseMonthlyCost);
}

export interface DowngradeResult {
  /** The model to move to, or null to stay on the current one. */
  target: ModelPrice | null;
  /** Cost today, with the levers the line already uses. */
  currentCost: number;
  /** Cost on the target at today's settings (equals currentCost if no change). */
  costAfter: number;
  /** currentCost - costAfter: the downgrade lever's own contribution. */
  saving: number;
  /** Up to three cheapest qualifying options, for the comparison table. */
  topOptions: Candidate[];
  reason: string;
}

/**
 * Why the line stays on its model when nothing cheaper qualifies. The
 * current model is not always a valid option itself: it may be legacy or
 * preview, or rated below the user's bar, and the message must say so
 * instead of calling it "the cheapest model that meets your bar".
 */
function stayReason(line: WorkloadLine, current: ModelPrice, tiers: TierTable): string {
  if (current.legacy || current.preview) {
    const kind = current.legacy ? "a legacy model" : "a preview model";
    return `${current.name} is ${kind}, but no current model that meets your quality bar is cheaper, so it stays.`;
  }
  const tier = tierFor(tiers, line, current.id);
  if (!ACCEPTED_TIERS[line.quality].includes(tier)) {
    return `${current.name} is rated "${tier}" for this task, below your quality bar. Every model that meets the bar costs more, so it stays.`;
  }
  return "You're already on the cheapest model that meets your quality bar.";
}

export function chooseDowngrade(
  line: WorkloadLine,
  current: ModelPrice,
  catalog: readonly ModelPrice[],
  tiers: TierTable,
): DowngradeResult {
  const currentCost = currentMonthlyCost(line, current);
  const candidates = rankCandidates(line, catalog, tiers);
  const topOptions = candidates.slice(0, 3);
  const noChange = (reason: string): DowngradeResult => ({
    target: null,
    currentCost,
    costAfter: currentCost,
    saving: 0,
    topOptions,
    reason,
  });

  if (candidates.length === 0) {
    return noChange("No model in the catalog meets this quality bar for this task.");
  }

  const currentBestCase = monthlyCost(line, current, { useCache: true, useBatch: true });
  const best = candidates[0];
  if (best.model.id === current.id || best.bestCaseMonthlyCost >= currentBestCase) {
    return noChange(stayReason(line, current, tiers));
  }

  const costAfter = monthlyCost(line, best.model, {
    useCache: line.alreadyCaching,
    useBatch: line.alreadyBatching,
  });
  return {
    target: best.model,
    currentCost,
    costAfter,
    saving: currentCost - costAfter,
    topOptions,
    reason: `${best.model.name} is rated "${best.tier}" for this task and is the cheapest option that meets your quality bar.`,
  };
}
