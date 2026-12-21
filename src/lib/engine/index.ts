import { CATALOG, getModel } from "@/lib/pricing/catalog";
import { TIERS } from "@/lib/tiers/tiers";
import {
  applyBatch,
  applyCaching,
  applyCommit,
  applyDowngrade,
  applyRouting,
  type EngineContext,
  type Lever,
} from "./levers";
import { initialState, lineCost, type PlanState } from "./plan";
import { rankCandidates, type Candidate } from "./recommend";
import type { LeverKey, WorkloadLine } from "./types";

export type { EngineContext } from "./levers";

/** The real catalog and tiers; tests pass their own fixture tiers instead. */
export const DEFAULT_CONTEXT: EngineContext = { catalog: CATALOG, tiers: TIERS };

/** Savings below this per month: "you're already efficient". */
export const EFFICIENT_BELOW_USD = 50;
/** Savings above this per month: offer a call with Meterline. */
export const HIGH_ABOVE_USD = 1_000;

export const LEVER_ORDER: readonly LeverKey[] = ["downgrade", "routing", "caching", "batch", "commit"];

/** One lever's effect on a line, measured on the state the previous lever left. */
export interface LeverStep {
  lever: LeverKey;
  applied: boolean;
  /** Monthly cost before and after this step. */
  before: number;
  after: number;
  /**
   * before - after. Can be negative: a model switch can cost more at today's
   * settings and still win once caching and batch are on.
   */
  saving: number;
  reason: string;
}

export interface LineResult {
  lineId: string;
  label?: string;
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  /** All five levers in order; the savings add up to monthlySavings. */
  steps: LeverStep[];
  finalState: PlanState;
  /** What to do with the line's model(s), in a few words. */
  recommendation: string;
  /** One sentence on why. */
  reason: string;
  /** Up to three cheapest models that meet the quality bar. */
  topOptions: Candidate[];
}

export type Flag = "efficient" | "normal" | "high";

export interface EngineResult {
  lines: LineResult[];
  totals: {
    currentMonthly: number;
    optimisedMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    byLever: Record<LeverKey, number>;
  };
  flag: Flag;
}

const LEVERS: Record<LeverKey, Lever> = {
  downgrade: applyDowngrade,
  routing: applyRouting,
  caching: applyCaching,
  batch: applyBatch,
  commit: applyCommit,
};

/**
 * Which of the two model levers a path uses. The other levers run on every
 * path. The order is the tie-break: on equal cost the simpler plan wins.
 */
const PATHS: readonly { downgrade: boolean; routing: boolean }[] = [
  { downgrade: false, routing: false },
  { downgrade: true, routing: false },
  { downgrade: false, routing: true },
  { downgrade: true, routing: true },
];

const SKIPPED_BY_CHOICE = "Not used: the plan without this step came out cheaper overall.";
const COST_EPSILON = 1e-9;

interface PathRun {
  steps: LeverStep[];
  state: PlanState;
  cost: number;
}

/**
 * Run the five levers in order. A lever left out of the path still gets a
 * step with saving 0; its reason is the lever's own skip reason if it
 * wouldn't apply anyway, or a note that the plan without it was cheaper.
 */
function runPath(
  line: WorkloadLine,
  ctx: EngineContext,
  path: { downgrade: boolean; routing: boolean },
): PathRun {
  let state = initialState(line);
  let cost = lineCost(line, state);
  const steps: LeverStep[] = [];

  for (const lever of LEVER_ORDER) {
    const outcome = LEVERS[lever](line, state, ctx);
    const used = lever === "downgrade" ? path.downgrade : lever === "routing" ? path.routing : true;
    if (used && outcome.applied) {
      const after = lineCost(line, outcome.state);
      steps.push({ lever, applied: true, before: cost, after, saving: cost - after, reason: outcome.reason });
      state = outcome.state;
      cost = after;
    } else {
      const reason = outcome.applied ? SKIPPED_BY_CHOICE : outcome.reason;
      steps.push({ lever, applied: false, before: cost, after: cost, saving: 0, reason });
    }
  }
  return { steps, state, cost };
}

/** Extra context for a downgrade step, added once the winning path is known. */
function explainDowngrade(line: WorkloadLine, step: LeverStep, state: PlanState): string {
  let reason = step.reason;
  if (step.saving < 0) {
    reason += " On its own it costs more at your current settings, but the later steps more than make up for that.";
  }
  const from = getModel(line.modelId);
  const to = getModel(state.segments[0].modelId);
  if (from.provider !== to.provider) {
    const redo = [line.alreadyCaching && "prompt caching", line.alreadyBatching && "batch processing"].filter(Boolean);
    if (redo.length > 0) reason += ` You'd need to set up ${redo.join(" and ")} again on the new provider.`;
  }
  return reason;
}

function describePlan(line: WorkloadLine, state: PlanState): string {
  const [main, easy] = state.segments.map((s) => getModel(s.modelId));
  const start = getModel(line.modelId);
  const keep = main.id === start.id ? `keep the rest on ${main.name}` : `move the rest to ${main.name}`;
  if (easy) return `Route about ${Math.round(state.segments[1].share * 100)}% of requests to ${easy.name} and ${keep}.`;
  if (main.id !== start.id) return `Switch to ${main.name}.`;
  return `Stay on ${main.name}.`;
}

/** Find the cheapest plan for one line and explain every step of it. */
export function optimiseLine(line: WorkloadLine, ctx: EngineContext = DEFAULT_CONTEXT): LineResult {
  let best: PathRun | null = null;
  for (const path of PATHS) {
    const run = runPath(line, ctx, path);
    if (!best || run.cost < best.cost - COST_EPSILON) best = run;
  }
  const { steps, state, cost } = best!;

  const downgrade = steps.find((s) => s.lever === "downgrade")!;
  const routing = steps.find((s) => s.lever === "routing")!;
  if (downgrade.applied) downgrade.reason = explainDowngrade(line, downgrade, state);

  // The sentence shown next to the recommendation: the model decision.
  const decisive = routing.applied ? routing : downgrade;
  const currentMonthly = steps[0].before;

  return {
    lineId: line.id,
    label: line.label,
    currentMonthly,
    optimisedMonthly: cost,
    monthlySavings: currentMonthly - cost,
    steps,
    finalState: state,
    recommendation: describePlan(line, state),
    reason: decisive.reason,
    topOptions: rankCandidates(line, ctx.catalog, ctx.tiers).slice(0, 3),
  };
}

export function flagFor(monthlySavings: number): Flag {
  if (monthlySavings < EFFICIENT_BELOW_USD) return "efficient";
  if (monthlySavings > HIGH_ABOVE_USD) return "high";
  return "normal";
}

/** Price a whole workload: every line optimised, plus totals and the flag. */
export function runEngine(lines: readonly WorkloadLine[], ctx: EngineContext = DEFAULT_CONTEXT): EngineResult {
  const results = lines.map((line) => optimiseLine(line, ctx));
  const byLever = Object.fromEntries(LEVER_ORDER.map((k) => [k, 0])) as Record<LeverKey, number>;
  let currentMonthly = 0;
  let optimisedMonthly = 0;
  for (const r of results) {
    currentMonthly += r.currentMonthly;
    optimisedMonthly += r.optimisedMonthly;
    for (const step of r.steps) byLever[step.lever] += step.saving;
  }
  const monthlySavings = currentMonthly - optimisedMonthly;
  return {
    lines: results,
    totals: {
      currentMonthly,
      optimisedMonthly,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      byLever,
    },
    flag: flagFor(monthlySavings),
  };
}
