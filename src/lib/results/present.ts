/**
 * Pure helpers that turn engine output into what the results view shows.
 * Kept out of the components so they can be unit-tested.
 */
import { LEVER_ORDER, type EngineResult } from "@/lib/engine";
import { tierFor, type Candidate } from "@/lib/engine/recommend";
import type { LeverKey, Tier, TierTable, WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { getModel, PROVIDER_NAMES } from "@/lib/pricing/catalog";
import { TIERS } from "@/lib/tiers/tiers";

export const LEVER_LABELS: Record<LeverKey, string> = {
  downgrade: "Cheaper model",
  routing: "Route easy requests",
  caching: "Prompt caching",
  batch: "Batch API",
  commit: "Meterline commit (20%)",
};

export const TIER_LABELS: Record<Tier, string> = {
  frontier: "Frontier",
  strong: "Strong",
  workable: "Workable",
  unsuitable: "Unsuitable",
};

const TIER_RANK: Record<Tier, number> = { unsuitable: 0, workable: 1, strong: 2, frontier: 3 };

/** The line runs on a retired or preview model, which we price but don't rate. */
export function isUnrated(line: WorkloadLine): boolean {
  const current = getModel(line.modelId);
  return Boolean(current.legacy || current.preview);
}

/** What the visitor gives up, or gains, by moving a line to this model. */
export function tradeOff(
  line: WorkloadLine,
  option: Pick<Candidate, "model" | "tier">,
  tiers: TierTable = TIERS,
): string {
  const current = getModel(line.modelId);
  if (option.model.id === current.id) return "What you use today, with every discount switched on.";

  const move =
    option.model.provider === current.provider
      ? "Same provider, so you only change the model name."
      : `Means moving to ${PROVIDER_NAMES[option.model.provider]}, so test your prompts there first.`;
  // Retired and preview models have no rating, which is not the same as a bad one.
  if (isUnrated(line)) return move;

  const today = tierFor(tiers, line, current.id);
  const step = TIER_RANK[option.tier] - TIER_RANK[today];
  const quality =
    step === 0
      ? `Rated the same as ${current.name}.`
      : `Rated ${step > 0 ? "above" : "below"} ${current.name} (${TIER_LABELS[option.tier]}, not ${TIER_LABELS[today]}).`;
  return `${quality} ${move}`;
}

/** Savings smaller than this (USD a month) are shown as zero, not as float noise. */
const NOISE = 0.005;

/** "saves $90 a month" / "adds $12 a month" / "no change". */
export function describeSaving(monthly: number): string {
  if (Math.abs(monthly) < NOISE) return "no change";
  return monthly > 0
    ? `saves ${formatUsdWhole(monthly)} a month`
    : `adds ${formatUsdWhole(-monthly)} a month`;
}

/** Signed short label for a bar end: "+$90" saved or "-$12" added cost. */
export function signedSaving(monthly: number): string {
  if (Math.abs(monthly) < NOISE) return "$0";
  return monthly > 0 ? `+${formatUsdWhole(monthly)}` : `-${formatUsdWhole(-monthly)}`;
}

/**
 * Round each part to whole cents so that the printed parts add up to the
 * printed total. Rounding them one by one can leave a cent over; it goes on
 * the largest part, where it matters least.
 */
export function roundToTotal(parts: readonly number[], total: number): number[] {
  const cents = parts.map((p) => Math.round(p * 100));
  const left = Math.round(total * 100) - cents.reduce((sum, c) => sum + c, 0);
  if (left !== 0 && cents.length > 0) {
    const largest = cents.reduce((best, c, i) => (Math.abs(c) > Math.abs(cents[best]) ? i : best), 0);
    cents[largest] += left;
  }
  return cents.map((c) => c / 100);
}

/**
 * The discount rows of the receipt, on the page and on the share image. In
 * whole cents, adding up to the gap between the two printed totals. Levers
 * that save nothing are left out.
 */
export function receiptLevers(totals: EngineResult["totals"]): { key: LeverKey; saving: number }[] {
  const savings = roundToTotal(
    LEVER_ORDER.map((k) => totals.byLever[k]),
    Math.round(totals.currentMonthly * 100) / 100 - Math.round(totals.optimisedMonthly * 100) / 100,
  );
  return LEVER_ORDER.map((key, i) => ({ key, saving: savings[i] })).filter(({ saving }) => saving !== 0);
}

/** Share of today's bill that is saved, or null when today's bill is zero. */
export function savingsShare(currentMonthly: number, monthlySavings: number): number | null {
  return currentMonthly > 0 ? monthlySavings / currentMonthly : null;
}

export interface BarGeometry {
  /** Where zero sits on the track, 0-100 from the left. */
  baselinePct: number;
  /** Each bar's left edge and width, 0-100. Positive bars start at the baseline. */
  bars: { startPct: number; widthPct: number }[];
}

/**
 * Lay out bars that grow right from zero for savings and left for added
 * cost, on one shared scale so lengths compare honestly.
 */
export function divergingBars(values: readonly number[]): BarGeometry {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min;
  if (span === 0) {
    return { baselinePct: 0, bars: values.map(() => ({ startPct: 0, widthPct: 0 })) };
  }
  const baselinePct = min < 0 ? (-min / span) * 100 : 0;
  return {
    baselinePct,
    bars: values.map((v) => {
      const widthPct = (Math.abs(v) / span) * 100;
      return { startPct: v >= 0 ? baselinePct : baselinePct - widthPct, widthPct };
    }),
  };
}

/** One sentence for screen readers that says what the chart shows. */
export function chartSummary(byLever: Record<LeverKey, number>, order: readonly LeverKey[]): string {
  const parts = order.map((k) => `${LEVER_LABELS[k]} ${describeSaving(byLever[k])}`);
  return `Monthly savings by lever: ${parts.join("; ")}.`;
}
