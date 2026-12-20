import { getModel } from "@/lib/pricing/catalog";
import { monthlyCost } from "./cost";
import type { WorkloadLine } from "./types";

/** Meterline's committed-capacity discount: a flat 20% off list price (per the brief). */
export const METERLINE_COMMIT_DISCOUNT = 0.2;

/** Part of a line's requests sent to one model. */
export interface Segment {
  modelId: string;
  /** Share (0-1) of the line's requests that go to this model. */
  share: number;
}

/**
 * How a line runs: which models get which share of its requests, and which
 * pricing levers are switched on. Every lever is a change from one state to
 * the next, and every state is priced by `lineCost`, so the savings of the
 * steps always add up to the total.
 */
export interface PlanState {
  /** Shares must add up to 1. */
  segments: readonly Segment[];
  caching: boolean;
  batching: boolean;
  /** Meterline's committed-capacity discount applied to the whole line. */
  commit: boolean;
}

/** The line as it runs today: one model, with the levers it already uses. */
export function initialState(line: WorkloadLine): PlanState {
  return {
    segments: [{ modelId: line.modelId, share: 1 }],
    caching: line.alreadyCaching,
    batching: line.alreadyBatching,
    commit: false,
  };
}

const SHARE_TOLERANCE = 1e-9;

/**
 * Monthly cost in USD of running `line` as `state` describes.
 *
 * Each segment is priced as its own smaller line (its share of the requests)
 * with `monthlyCost`. That matters for caching: each model keeps its own
 * cache, so a model that gets fewer requests gets a lower hit rate.
 */
export function lineCost(line: WorkloadLine, state: PlanState): number {
  const shareSum = state.segments.reduce((sum, s) => sum + s.share, 0);
  if (Math.abs(shareSum - 1) > SHARE_TOLERANCE) {
    throw new Error(`Segment shares must add up to 1, got ${shareSum}`);
  }

  let total = 0;
  for (const segment of state.segments) {
    if (segment.share <= 0) continue;
    const part: WorkloadLine = {
      ...line,
      requestsPerMonth: line.requestsPerMonth * segment.share,
    };
    total += monthlyCost(part, getModel(segment.modelId), {
      useCache: state.caching,
      useBatch: state.batching,
    });
  }
  return state.commit ? total * (1 - METERLINE_COMMIT_DISCOUNT) : total;
}
