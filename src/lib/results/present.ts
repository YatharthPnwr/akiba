/**
 * Pure helpers that turn engine output into what the results view shows.
 * Kept out of the components so they can be unit-tested.
 */
import { LEVER_ORDER, type EngineResult, type LineResult } from "@/lib/engine";
import { ACCEPTED_TIERS, tierFor, type Candidate } from "@/lib/engine/recommend";
import type { LeverKey, Tier, TierTable, WorkloadLine } from "@/lib/engine/types";
import { formatUsd, formatUsdWhole } from "@/lib/format";
import { getModel, PROVIDER_NAMES, type ModelPrice } from "@/lib/pricing/catalog";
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

/**
 * Why a line stays as it is when the whole bill is too small to be worth a
 * change. "Fine" is about the price only, so a model rated below the visitor's
 * bar gets a second sentence that says so.
 */
export function keepReason(
  line: WorkloadLine,
  result: Pick<LineResult, "monthlySavings">,
  tiers: TierTable = TIERS,
): string {
  const current = getModel(line.modelId);
  const price =
    result.monthlySavings < NOISE
      ? "There is nothing to save here."
      : `The cheapest plan would save ${formatUsd(result.monthlySavings)} a month, which isn't worth the work.`;
  if (isUnrated(line) || ACCEPTED_TIERS[line.quality].includes(tierFor(tiers, line, current.id))) return price;
  return `${price} That is about the price only: public benchmarks rate ${current.name} below your quality bar for this kind of work, so check its answers.`;
}

/** "saves $90 a month" / "adds $12 a month" / "no change". */
export function describeSaving(monthly: number): string {
  if (Math.abs(monthly) < NOISE) return "no change";
  return monthly > 0
    ? `saves ${formatUsdWhole(monthly)} a month`
    : `adds ${formatUsdWhole(-monthly)} a month`;
}

/** Signed short label for a bar end: "+$90" saved or "-$12" added cost. */
export function billChange(saving: number): string {
  if (Math.abs(saving) < NOISE) return "$0";
  return saving > 0 ? `−${formatUsdWhole(saving)}` : `+${formatUsdWhole(-saving)}`;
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


/** One sentence for screen readers that says what the chart shows. */
export function chartSummary(byLever: Record<LeverKey, number>, order: readonly LeverKey[]): string {
  const parts = order.map((k) => `${LEVER_LABELS[k]} ${describeSaving(byLever[k])}`);
  return `Monthly savings by lever: ${parts.join("; ")}.`;
}

/** One word per lever, for places with an icon next to it. */
export const LEVER_WORDS: Record<LeverKey, string> = {
  downgrade: "Cheaper model",
  routing: "Routing",
  caching: "Caching",
  batch: "Batch",
  commit: "20% commit",
};

/** "Claude Sonnet 5.6" -> "Sonnet 5.6", for use next to the maker's logo. */
export function shortName(model: Pick<ModelPrice, "name">): string {
  return model.name.replace(/^(Claude|Gemini|DeepSeek|Mistral) /, "").replace(/ \(on Groq\)$/, "");
}

/** Where a line's requests go in the plan. Two nodes when easy requests are routed to a small model. */
export interface PlanNode {
  model: ModelPrice;
  /** 0-1, share of the line's requests. */
  share: number;
  role: "all" | "easy" | "rest";
}

export function planNodes(result: Pick<LineResult, "finalState">): PlanNode[] {
  const { segments } = result.finalState;
  if (segments.length === 1) return [{ model: getModel(segments[0].modelId), share: 1, role: "all" }];
  // Routing puts the main model first and the small one second.
  return segments.map((s, i) => ({ model: getModel(s.modelId), share: s.share, role: i === 0 ? "rest" : "easy" }));
}

/** The line that saves the most, as today's model and what takes over. For the pass and the share image. */
export function mainSwap(lines: readonly WorkloadLine[], result: Pick<EngineResult, "lines">): { from: string; to: string[] } {
  const biggest = result.lines.reduce((best, l) => (l.monthlySavings > best.monthlySavings ? l : best), result.lines[0]);
  const line = lines.find((l) => l.id === biggest.lineId) ?? lines[0];
  return { from: line.modelId, to: planNodes(biggest).map((n) => n.model.id) };
}

export interface TradeOffTag {
  kind: "up" | "same" | "down" | "move" | "stay";
  label: string;
}

/** The trade-off as two short tags. tradeOff() is the same thing as a sentence. */
export function tradeOffTags(
  line: WorkloadLine,
  option: Pick<Candidate, "model" | "tier">,
  tiers: TierTable = TIERS,
): TradeOffTag[] {
  const current = getModel(line.modelId);
  if (option.model.id === current.id) return [{ kind: "stay", label: "In use today" }];
  const move: TradeOffTag =
    option.model.provider === current.provider
      ? { kind: "stay", label: "Same provider" }
      : { kind: "move", label: "New provider" };
  if (isUnrated(line)) return [move];
  const step = TIER_RANK[option.tier] - TIER_RANK[tierFor(tiers, line, current.id)];
  const quality: TradeOffTag =
    step === 0
      ? { kind: "same", label: "Same quality" }
      : step > 0
        ? { kind: "up", label: "Higher quality" }
        : { kind: "down", label: "Lower quality" };
  return [quality, move];
}

export interface WaterfallRow {
  key: LeverKey | "today" | "after";
  /** Dollars a month: the bill for "today" and "after", the saving for a lever. */
  value: number;
  /** Where the bar sits on the track, 0-100. */
  startPct: number;
  widthPct: number;
}

/** The bill step by step: each lever's bar covers exactly the part of the bill it removes. */
export function waterfall(totals: EngineResult["totals"]): WaterfallRow[] {
  const steps = LEVER_ORDER.reduce<{ key: LeverKey; before: number; after: number }[]>((rows, key) => {
    const before = rows.at(-1)?.after ?? totals.currentMonthly;
    return [...rows, { key, before, after: before - totals.byLever[key] }];
  }, []);
  const max = Math.max(totals.currentMonthly, ...steps.map((s) => s.after)) || 1;
  const pct = (n: number) => (Math.max(0, n) / max) * 100;
  return [
    { key: "today", value: totals.currentMonthly, startPct: 0, widthPct: pct(totals.currentMonthly) },
    ...steps.map(({ key, before, after }) => ({
      key,
      value: before - after,
      startPct: pct(Math.min(before, after)),
      widthPct: Math.abs(pct(before) - pct(after)),
    })),
    { key: "after", value: totals.optimisedMonthly, startPct: 0, widthPct: pct(totals.optimisedMonthly) },
  ];
}

/** Every model in use today and every model in the plan, without repeats, biggest bill first. */
export function modelsBeforeAndAfter(
  lines: readonly WorkloadLine[],
  result: Pick<EngineResult, "lines">,
): { before: { model: ModelPrice; gone: boolean }[]; after: ModelPrice[] } {
  const rows = [...result.lines]
    .sort((a, b) => b.currentMonthly - a.currentMonthly)
    .map((r) => ({
      from: getModel((lines.find((l) => l.id === r.lineId) ?? lines[0]).modelId),
      to: planNodes(r).map((n) => n.model),
    }));
  const unique = (models: ModelPrice[]) => [...new Map(models.map((m) => [m.id, m])).values()];
  const after = unique(rows.flatMap((r) => r.to));
  const before = unique(rows.map((r) => r.from));
  return { before: before.map((model) => ({ model, gone: !after.some((m) => m.id === model.id) })), after };
}

export interface Stair {
  key: LeverKey | "today" | "after";
  /** The bill after this step, in dollars a month. */
  bill: number;
  /** What the step took off. Negative when it added cost. */
  saving: number;
  /** Heights, 0-100: the part of the bill both sides share, and what this step took off or added. */
  solidPct: number;
  changePct: number;
}

/** The bill as a staircase, left to right. Steps that change nothing are left out. */
export function staircase(totals: EngineResult["totals"]): Stair[] {
  return waterfall(totals)
    .filter(({ key, value }) => key === "today" || key === "after" || Math.abs(value) >= 0.5)
    .map(({ key, value, startPct, widthPct }) => {
      if (key === "today" || key === "after") {
        return { key, bill: value, saving: 0, solidPct: widthPct, changePct: 0 };
      }
      const done = LEVER_ORDER.slice(0, LEVER_ORDER.indexOf(key) + 1);
      const bill = done.reduce((left, k) => left - totals.byLever[k], totals.currentMonthly);
      return { key, bill, saving: value, solidPct: startPct, changePct: widthPct };
    });
}
