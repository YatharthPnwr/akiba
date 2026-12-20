import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/catalog";
import { monthlyCost } from "./cost";
import { initialState, lineCost, type PlanState } from "./plan";
import type { WorkloadLine } from "./types";

const sonnet = getModel("anthropic/claude-sonnet-5-5"); // $2 in / $10 out
const haiku = getModel("anthropic/claude-haiku-5-5");

/** 10k requests/month on Sonnet, 2,000 input + 500 output tokens each. */
function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    modelId: sonnet.id,
    requestsPerMonth: 10_000,
    inputTokens: 2_000,
    outputTokens: 500,
    taskType: "extraction",
    quality: "good_enough",
    cachedPrefixShare: 0,
    deferrableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    ...overrides,
  };
}

const off = { caching: false, batching: false, commit: false };

describe("initialState", () => {
  it("runs the whole line on its current model with the levers it already uses", () => {
    const l = line({ alreadyCaching: true, alreadyBatching: false });
    expect(initialState(l)).toEqual({
      segments: [{ modelId: sonnet.id, share: 1 }],
      caching: true,
      batching: false,
      commit: false,
    });
  });
});

describe("lineCost", () => {
  it("prices a one-model state exactly like monthlyCost", () => {
    const l = line({ cachedPrefixShare: 0.5, deferrableShare: 0.3 });
    const state: PlanState = { ...off, segments: [{ modelId: sonnet.id, share: 1 }], caching: true, batching: true };
    expect(lineCost(l, state)).toBeCloseTo(
      monthlyCost(l, sonnet, { useCache: true, useBatch: true }),
      9,
    );
  });

  it("prices a split as the sum of each model's share of the requests", () => {
    // 4,000 requests on Sonnet + 6,000 on Haiku
    const l = line();
    const state: PlanState = {
      ...off,
      segments: [
        { modelId: sonnet.id, share: 0.4 },
        { modelId: haiku.id, share: 0.6 },
      ],
    };
    const expected =
      monthlyCost({ ...l, requestsPerMonth: 4_000 }, sonnet, { useCache: false, useBatch: false }) +
      monthlyCost({ ...l, requestsPerMonth: 6_000 }, haiku, { useCache: false, useBatch: false });
    expect(lineCost(l, state)).toBeCloseTo(expected, 9);
    // Hand check: Sonnet 4k x (2,000 x $2 + 500 x $10) / 1M = $36
    expect(monthlyCost({ ...l, requestsPerMonth: 4_000 }, sonnet, { useCache: false, useBatch: false })).toBeCloseTo(36, 9);
  });

  it("gives each model its own cache hit rate, based on the requests it gets", () => {
    // Same model, same requests, but split into two halves with separate caches:
    // each half gets half the traffic, so its cache is colder and it costs more.
    const l = line({ cachedPrefixShare: 0.5 });
    const whole: PlanState = { ...off, caching: true, segments: [{ modelId: sonnet.id, share: 1 }] };
    const halves: PlanState = {
      ...off,
      caching: true,
      segments: [
        { modelId: sonnet.id, share: 0.5 },
        { modelId: sonnet.id, share: 0.5 },
      ],
    };
    expect(lineCost(l, halves)).toBeGreaterThan(lineCost(l, whole));
  });

  it("applies the Meterline commit as exactly 20% off the rest", () => {
    const l = line({ cachedPrefixShare: 0.5, deferrableShare: 0.5 });
    const state: PlanState = { segments: [{ modelId: sonnet.id, share: 1 }], caching: true, batching: true, commit: false };
    expect(lineCost(l, { ...state, commit: true })).toBeCloseTo(lineCost(l, state) * 0.8, 9);
  });

  it("rejects a state whose shares don't add up to 1", () => {
    const state: PlanState = { ...off, segments: [{ modelId: sonnet.id, share: 0.7 }] };
    expect(() => lineCost(line(), state)).toThrow(/add up to 1/);
  });
});
