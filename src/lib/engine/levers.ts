import { getModel, type ModelPrice } from "@/lib/pricing/catalog";
import { batchableShare, canCache } from "./cost";
import { lineCost, type PlanState } from "./plan";
import { chooseDowngrade, tierFor } from "./recommend";
import type { TaskType, TierTable, WorkloadLine } from "./types";

/**
 * Assumed share of requests a small model handles as well as a big one, per
 * task type. Judgment calls, not measurements (see DEVLOG.md, 2026-12-20).
 * Used only when the line has no `easyShare` of its own.
 */
export const DEFAULT_EASY_SHARE: Record<TaskType, number> = {
  extraction: 0.6,
  summarisation: 0.4,
  chat: 0.3,
  rag: 0.3,
  code: 0.15,
  agentic: 0,
};

/** What the levers need to know besides the line itself. */
export interface EngineContext {
  catalog: readonly ModelPrice[];
  tiers: TierTable;
}

/** The result of trying one lever on a state. */
export interface LeverOutcome {
  state: PlanState;
  /** False if the lever changed nothing; `reason` says why. */
  applied: boolean;
  reason: string;
}

/** Every lever has this shape; the engine chains them. */
export type Lever = (line: WorkloadLine, state: PlanState, ctx: EngineContext) => LeverOutcome;

const unchanged = (state: PlanState, reason: string): LeverOutcome => ({
  state,
  applied: false,
  reason,
});

/** The easy share routing will use for this line. */
export function easyShareFor(line: WorkloadLine): number {
  return line.easyShare ?? DEFAULT_EASY_SHARE[line.taskType];
}

/** Move the whole line to the cheapest model that meets its quality bar. */
export function applyDowngrade(
  line: WorkloadLine,
  state: PlanState,
  ctx: EngineContext,
): LeverOutcome {
  const current = getModel(state.segments[0].modelId);
  const choice = chooseDowngrade(line, current, ctx.catalog, ctx.tiers);
  if (!choice.target) return unchanged(state, choice.reason);
  return {
    state: { ...state, segments: [{ modelId: choice.target.id, share: 1 }] },
    applied: true,
    reason: choice.reason,
  };
}

/**
 * The cheapest current small model from `provider` that can do this task at
 * all (tier "workable" or better), or null if there isn't one.
 */
export function smallModelFor(
  line: WorkloadLine,
  provider: ModelPrice["provider"],
  ctx: EngineContext,
): ModelPrice | null {
  const options = ctx.catalog.filter(
    (m) =>
      m.provider === provider &&
      m.size === "small" &&
      !m.legacy &&
      !m.preview &&
      tierFor(ctx.tiers, line, m.id) !== "unsuitable",
  );
  if (options.length === 0) return null;
  return options.reduce((a, b) => (a.inputPerM + a.outputPerM <= b.inputPerM + b.outputPerM ? a : b));
}

/**
 * Send the line's easy share to its provider's small model; the rest stays
 * on the model the line runs on now. The small model doesn't have to meet
 * the user's quality bar: by definition, easy requests don't need it. It
 * does have to be rated at least "workable" for the task.
 */
export function applyRouting(
  line: WorkloadLine,
  state: PlanState,
  ctx: EngineContext,
): LeverOutcome {
  if (state.segments.length !== 1) return unchanged(state, "This line is already split across models.");
  const easy = easyShareFor(line);
  if (easy <= 0) {
    return unchanged(state, "No requests are assumed easy enough for a small model on this task.");
  }

  const main = getModel(state.segments[0].modelId);
  const small = smallModelFor(line, main.provider, ctx);
  if (!small) return unchanged(state, `No small ${main.provider} model is rated for this task.`);
  if (small.id === main.id) return unchanged(state, `${main.name} is already the small model.`);

  // Every request easy: the whole line moves, with no empty segment left behind.
  const all = easy >= 1;
  const routed: PlanState = {
    ...state,
    segments: all
      ? [{ modelId: small.id, share: 1 }]
      : [
          { modelId: main.id, share: 1 - easy },
          { modelId: small.id, share: easy },
        ],
  };
  if (lineCost(line, routed) >= lineCost(line, state)) {
    return unchanged(state, `Routing to ${small.name} wouldn't lower the cost.`);
  }
  const pct = Math.round(easy * 100);
  return {
    state: routed,
    applied: true,
    reason: all
      ? `All requests are marked easy, so send them all to ${small.name}.`
      : `Send about ${pct}% of requests (the easy ones) to ${small.name} and keep the rest on ${main.name}.`,
  };
}

/** Turn on prompt caching for the repeated prefix, if it lowers the cost. */
export function applyCaching(
  line: WorkloadLine,
  state: PlanState,
): LeverOutcome {
  if (state.caching) return unchanged(state, "Already using prompt caching.");
  if (line.cachedPrefixShare <= 0) return unchanged(state, "No repeated prefix to cache.");
  const models = state.segments.map((s) => getModel(s.modelId));
  if (!models.some((m) => canCache(line, m))) {
    return unchanged(state, "The repeated prefix is shorter than the provider's caching minimum, or the model has no caching.");
  }

  const cached: PlanState = { ...state, caching: true };
  if (lineCost(line, cached) >= lineCost(line, state)) {
    return unchanged(
      state,
      "Too few requests to keep the cache warm: most would miss and pay the cache-write price, so caching would cost more.",
    );
  }
  return { state: cached, applied: true, reason: "Turn on prompt caching for the repeated prefix." };
}

/** Send the deferrable share through the provider's batch API. */
export function applyBatch(
  line: WorkloadLine,
  state: PlanState,
): LeverOutcome {
  if (state.batching) return unchanged(state, "Already using batch processing.");
  if (line.deferrableShare <= 0) return unchanged(state, "No requests can wait, so batch pricing doesn't apply.");
  if (batchableShare(line) <= 0) {
    return unchanged(state, "Each step of an agent waits for the one before it, so its requests can't be sent as a batch.");
  }
  const models = state.segments.map((s) => getModel(s.modelId));
  if (!models.some((m) => m.batch)) return unchanged(state, "The provider has no batch API.");

  const batched: PlanState = { ...state, batching: true };
  if (lineCost(line, batched) >= lineCost(line, state)) {
    return unchanged(state, "Batch pricing wouldn't lower the cost here.");
  }
  const pct = Math.round(line.deferrableShare * 100);
  return {
    state: batched,
    applied: true,
    reason: `Send the ${pct}% of requests that can wait through the batch API.`,
  };
}

/** Meterline's committed-capacity discount on whatever spend remains. */
export function applyCommit(_line: WorkloadLine, state: PlanState): LeverOutcome {
  if (state.commit) return unchanged(state, "Already on Meterline committed capacity.");
  return {
    state: { ...state, commit: true },
    applied: true,
    reason: "Meterline committed capacity: an assumed flat 20% off list price on the remaining spend.",
  };
}
