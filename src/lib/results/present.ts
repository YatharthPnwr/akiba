/**
 * Pure helpers that turn engine output into what the results view shows.
 * Kept out of the components so they can be unit-tested.
 */
import type { LeverKey, Tier } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";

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
