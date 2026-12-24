import { describe, expect, it } from "vitest";
import { CATALOG, getModel } from "@/lib/pricing/catalog";
import {
  applyBatch,
  applyCaching,
  applyCommit,
  applyDowngrade,
  applyRouting,
  type EngineContext,
} from "./levers";
import { initialState, lineCost } from "./plan";
import type { TierTable, WorkloadLine } from "./types";

/** Fixture tiers so these tests don't depend on the real MODEL_TIERS data. */
const tiers: TierTable = {
  extraction: {
    "anthropic/claude-opus-5-6": "frontier",
    "anthropic/claude-sonnet-5-6": "strong",
    "anthropic/claude-haiku-5-5": "workable",
  },
  chat: {},
  summarisation: {},
  code: {},
  rag: {},
  agentic: {
    "anthropic/claude-opus-5-6": "frontier",
    "anthropic/claude-haiku-5-5": "workable",
  },
};
const ctx: EngineContext = { catalog: CATALOG, tiers };

const opus = getModel("anthropic/claude-opus-5-6"); // $4 in / $20 out
const sonnet = getModel("anthropic/claude-sonnet-5-6");
const haiku = getModel("anthropic/claude-haiku-5-5"); // $0.10 in / $0.50 out

/** A ticket tagger on Opus: 10k requests/month, 2,000 in + 500 out tokens. */
function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    modelId: opus.id,
    requestsPerMonth: 10_000,
    inputTokens: 2_000,
    outputTokens: 500,
    taskType: "extraction",
    quality: "frontier",
    cachedPrefixShare: 0,
    deferrableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    ...overrides,
  };
}

describe("applyDowngrade", () => {
  it("moves the whole line to the cheapest model that meets the bar", () => {
    const l = line({ quality: "good_enough" }); // strong is enough -> Sonnet
    const out = applyDowngrade(l, initialState(l), ctx);
    expect(out.applied).toBe(true);
    expect(out.state.segments).toEqual([{ modelId: sonnet.id, share: 1 }]);
  });

  it("changes nothing when only the current model meets a frontier bar", () => {
    const l = line({ quality: "frontier" });
    const out = applyDowngrade(l, initialState(l), ctx);
    expect(out.applied).toBe(false);
    expect(out.state).toEqual(initialState(l));
  });
});

describe("applyRouting", () => {
  it("sends the task's default easy share to the provider's small model", () => {
    // Extraction default: 60% easy. Before: 10k x (2,000 x $4 + 500 x $20) / 1M = $180.
    // After: 4k on Opus = $72, plus 6k on Haiku x (2,000 x $0.10 + 500 x $0.50) / 1M = $2.70.
    const l = line();
    const out = applyRouting(l, initialState(l), ctx);
    expect(out.applied).toBe(true);
    expect(out.state.segments).toEqual([
      { modelId: opus.id, share: 0.4 },
      { modelId: haiku.id, share: 0.6 },
    ]);
    expect(lineCost(l, initialState(l))).toBeCloseTo(180, 9);
    expect(lineCost(l, out.state)).toBeCloseTo(74.7, 9);
  });

  it("uses the line's own easy share when it has one", () => {
    const l = line({ easyShare: 0.2 });
    const out = applyRouting(l, initialState(l), ctx);
    expect(out.state.segments[1]).toEqual({ modelId: haiku.id, share: 0.2 });
  });

  it("moves the whole line, with no empty segment, when every request is easy", () => {
    // Found by the property test: easyShare 1 used to leave Opus in the plan with 0%.
    const l = line({ easyShare: 1 });
    const out = applyRouting(l, initialState(l), ctx);
    expect(out.state.segments).toEqual([{ modelId: haiku.id, share: 1 }]);
    expect(out.reason).toMatch(/send them all to/);
  });

  it("does nothing for agentic work, where no requests are assumed easy", () => {
    const l = line({ taskType: "agentic" });
    expect(applyRouting(l, initialState(l), ctx).applied).toBe(false);
  });

  it("does nothing when the small model isn't rated for the task", () => {
    const l = line({ taskType: "chat" }); // fixture has no chat tiers
    const out = applyRouting(l, initialState(l), ctx);
    expect(out.applied).toBe(false);
    expect(out.reason).toMatch(/No small/);
  });

  it("does nothing when the line is already on the small model", () => {
    const l = line({ modelId: haiku.id });
    expect(applyRouting(l, initialState(l), ctx).applied).toBe(false);
  });
});

describe("applyCaching", () => {
  it("gives no caching saving to a line that already caches", () => {
    const l = line({ cachedPrefixShare: 0.8, alreadyCaching: true });
    const out = applyCaching(l, initialState(l));
    expect(out.applied).toBe(false);
    expect(out.reason).toMatch(/Already/);
  });

  it("skips caching when traffic is too low to keep the cache warm", () => {
    // Opus: 5-minute cache, $5 write vs $4 input. 1,000 requests/month -> ~11% hits.
    const l = line({ requestsPerMonth: 1_000, cachedPrefixShare: 0.8 });
    const out = applyCaching(l, initialState(l));
    expect(out.applied).toBe(false);
    expect(out.reason).toMatch(/Too few requests/);
  });

  it("turns caching on when it lowers the cost", () => {
    const l = line({ requestsPerMonth: 100_000, cachedPrefixShare: 0.8 });
    const out = applyCaching(l, initialState(l));
    expect(out.applied).toBe(true);
    expect(lineCost(l, out.state)).toBeLessThan(lineCost(l, initialState(l)));
  });
});

describe("applyBatch", () => {
  it("does nothing when no requests can wait", () => {
    const l = line({ deferrableShare: 0 });
    expect(applyBatch(l, initialState(l)).applied).toBe(false);
  });

  it("does nothing for a provider without a batch API", () => {
    const l = line({ modelId: "deepseek/deepseek-v4-pro", deferrableShare: 0.5 });
    const out = applyBatch(l, initialState(l));
    expect(out.applied).toBe(false);
    expect(out.reason).toMatch(/no batch API/);
  });

  it("discounts only the deferrable share", () => {
    // 50% of requests can wait, at 50% off: $180 -> 0.5 x 180 + 0.5 x 90 = $135
    const l = line({ deferrableShare: 0.5 });
    const out = applyBatch(l, initialState(l));
    expect(out.applied).toBe(true);
    expect(lineCost(l, out.state)).toBeCloseTo(135, 9);
  });

  it("never batches an agent, whose steps wait for each other, unless the team already does", () => {
    const nightly = line({ taskType: "agentic", deferrableShare: 1 });
    const out = applyBatch(nightly, initialState(nightly));
    expect(out.applied).toBe(false);
    expect(out.reason).toMatch(/waits for the one before it/);
    // $180 at list price, $90 with the batch discount the team says it gets.
    const batching = { ...nightly, alreadyBatching: true };
    expect(lineCost(nightly, initialState(nightly))).toBeCloseTo(180, 9);
    expect(lineCost(batching, initialState(batching))).toBeCloseTo(90, 9);
  });
});

describe("applyCommit", () => {
  it("takes Meterline's 20% off whatever spend remains", () => {
    const l = line({ deferrableShare: 0.5 });
    const batched = applyBatch(l, initialState(l)).state;
    const out = applyCommit(l, batched);
    expect(out.applied).toBe(true);
    expect(lineCost(l, out.state)).toBeCloseTo(135 * 0.8, 9);
  });
});
