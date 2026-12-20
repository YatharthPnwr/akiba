import { describe, expect, it } from "vitest";
import { CATALOG, getModel } from "@/lib/pricing/catalog";
import { flagFor, optimiseLine, runEngine, type EngineContext, type LineResult } from "./index";
import type { TierTable, WorkloadLine } from "./types";

/** Fixture tiers so these tests don't depend on the real MODEL_TIERS data. */
const tiers: TierTable = {
  extraction: {
    "anthropic/claude-opus-5-5": "frontier",
    "anthropic/claude-sonnet-5-5": "strong",
    "anthropic/claude-haiku-5-5": "workable",
  },
  chat: {
    "anthropic/claude-opus-5-5": "frontier",
    "anthropic/claude-sonnet-5-5": "strong",
    "google/gemini-3.8-flash": "strong",
    "anthropic/claude-haiku-5-5": "workable",
  },
  code: {
    "groq/qwen3.8-27b": "strong", // preview: accepted as input, never recommended
    "anthropic/claude-sonnet-5-5": "strong",
  },
  summarisation: {},
  rag: {},
  agentic: {},
};
const ctx: EngineContext = { catalog: CATALOG, tiers };

const opus = getModel("anthropic/claude-opus-5-5"); // $4 in / $20 out
const sonnet = getModel("anthropic/claude-sonnet-5-5"); // $2 in / $10 out
const haiku = getModel("anthropic/claude-haiku-5-5"); // $0.10 in / $0.50 out
const gemini = getModel("google/gemini-3.8-flash");
const qwen = getModel("groq/qwen3.8-27b"); // $0.80 in / $4 out, no caching, no batch

/** A ticket tagger on Opus: 10k requests/month, 2,000 in + 500 out tokens = $180/month. */
function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    modelId: opus.id,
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

const savings = (r: LineResult) => Object.fromEntries(r.steps.map((s) => [s.lever, s.saving]));

/** Every step starts where the last one ended, and the savings add up to the total. */
function expectTelescopes(r: LineResult) {
  expect(r.steps.map((s) => s.lever)).toEqual(["downgrade", "routing", "caching", "batch", "commit"]);
  expect(r.steps[0].before).toBeCloseTo(r.currentMonthly, 9);
  for (let i = 1; i < r.steps.length; i++) expect(r.steps[i].before).toBeCloseTo(r.steps[i - 1].after, 9);
  expect(r.steps.at(-1)!.after).toBeCloseTo(r.optimisedMonthly, 9);
  const sum = r.steps.reduce((total, s) => total + s.saving, 0);
  expect(sum).toBeCloseTo(r.currentMonthly - r.optimisedMonthly, 9);
}

describe("optimiseLine: choosing between the paths", () => {
  it("downgrades and then routes when that is cheapest", () => {
    // Stay + route:     40% Opus $72 + 60% Haiku $2.70 = $74.70
    // Downgrade:        all on Sonnet                  = $90
    // Downgrade + route: 40% Sonnet $36 + 60% Haiku $2.70 = $38.70 <- cheapest
    // Then Meterline 20%: $38.70 x 0.8 = $30.96
    const r = optimiseLine(line(), ctx);
    expect(r.finalState.segments).toEqual([
      { modelId: sonnet.id, share: 0.4 },
      { modelId: haiku.id, share: 0.6 },
    ]);
    expect(r.currentMonthly).toBeCloseTo(180, 6);
    expect(r.optimisedMonthly).toBeCloseTo(30.96, 6);
    const s = savings(r);
    expect(s.downgrade).toBeCloseTo(90, 6);
    expect(s.routing).toBeCloseTo(51.3, 6);
    expect(s.caching).toBe(0);
    expect(s.batch).toBe(0);
    expect(s.commit).toBeCloseTo(7.74, 6);
    expect(r.recommendation).toBe(
      `Route about 60% of requests to ${haiku.name} and move the rest to ${sonnet.name}.`,
    );
    expectTelescopes(r);
  });

  it("routes without a downgrade when nothing cheaper meets the bar", () => {
    // Only Opus is frontier for extraction. Route: $74.70, then x 0.8 = $59.76.
    const r = optimiseLine(line({ quality: "frontier" }), ctx);
    expect(r.steps[0].applied).toBe(false);
    expect(r.steps[0].reason).toMatch(/already on the cheapest model/);
    expect(r.optimisedMonthly).toBeCloseTo(59.76, 6);
    expect(r.recommendation).toBe(`Route about 60% of requests to ${haiku.name} and keep the rest on ${opus.name}.`);
    expectTelescopes(r);
  });

  it("keeps a downgrade step that costs more on its own when the plan still wins", () => {
    // Qwen on Groq has no caching. Sonnet's list price is higher, but with a
    // 95k-token cached prefix and heavy traffic it ends far cheaper.
    // Qwen today: 100k x (100,000 x $0.80 + 100 x $4) / 1M = $8,040
    // Sonnet at today's settings (no caching): 100k x (100,000 x $2 + 100 x $10) / 1M = $20,100
    const l = line({
      modelId: qwen.id,
      taskType: "code",
      requestsPerMonth: 100_000,
      inputTokens: 100_000,
      outputTokens: 100,
      cachedPrefixShare: 0.95,
    });
    const r = optimiseLine(l, ctx);
    const [downgrade, , caching] = r.steps;
    expect(downgrade.applied).toBe(true);
    expect(downgrade.saving).toBeCloseTo(8_040 - 20_100, 6);
    expect(downgrade.reason).toMatch(/later steps more than make up/);
    expect(caching.applied).toBe(true);
    expect(caching.saving).toBeGreaterThan(-downgrade.saving);
    expect(r.optimisedMonthly).toBeLessThan(r.currentMonthly);
    expectTelescopes(r);
  });

  it("never ends above the plan that keeps the current model", () => {
    for (const quality of ["frontier", "good_enough", "cheapest"] as const) {
      const r = optimiseLine(line({ quality, cachedPrefixShare: 0.5, deferrableShare: 0.3 }), ctx);
      expect(r.optimisedMonthly).toBeLessThanOrEqual(r.currentMonthly * 0.8 + 1e-9);
      expectTelescopes(r);
    }
  });
});

describe("optimiseLine: honesty about what the line already does", () => {
  it("gives no caching saving to a line that already caches", () => {
    const r = optimiseLine(line({ cachedPrefixShare: 0.8, alreadyCaching: true }), ctx);
    const caching = r.steps.find((s) => s.lever === "caching")!;
    expect(caching.applied).toBe(false);
    expect(caching.saving).toBe(0);
    expect(caching.reason).toBe("Already using prompt caching.");
  });

  it("warns that caching must be set up again after a switch to another provider", () => {
    // Chat, good enough: Gemini 3.8 Flash beats every Anthropic option.
    const r = optimiseLine(line({ taskType: "chat", alreadyCaching: true, cachedPrefixShare: 0.5 }), ctx);
    expect(r.finalState.segments).toEqual([{ modelId: gemini.id, share: 1 }]);
    expect(r.recommendation).toBe(`Switch to ${gemini.name}.`);
    expect(r.reason).toMatch(/set up prompt caching again on the new provider/);
  });
});

describe("runEngine", () => {
  it("adds up the lines, the levers and the year", () => {
    const lines = [line({ id: "a" }), line({ id: "b", quality: "frontier" })];
    const result = runEngine(lines, ctx);
    const [a, b] = result.lines;
    expect(result.totals.currentMonthly).toBeCloseTo(360, 6);
    expect(result.totals.optimisedMonthly).toBeCloseTo(30.96 + 59.76, 6);
    expect(result.totals.monthlySavings).toBeCloseTo(a.monthlySavings + b.monthlySavings, 9);
    expect(result.totals.annualSavings).toBeCloseTo(result.totals.monthlySavings * 12, 9);
    const leverSum = Object.values(result.totals.byLever).reduce((x, y) => x + y, 0);
    expect(leverSum).toBeCloseTo(result.totals.monthlySavings, 9);
    expect(result.flag).toBe("normal");
  });

  it("flags a small workload as already efficient", () => {
    // Haiku, $4.50/month: nothing to downgrade to, only Meterline's 20% ($0.90).
    const result = runEngine([line({ modelId: haiku.id, quality: "cheapest" })], ctx);
    expect(result.totals.monthlySavings).toBeCloseTo(0.9, 6);
    expect(result.flag).toBe("efficient");
  });

  it("handles an empty workload", () => {
    const result = runEngine([], ctx);
    expect(result.totals.monthlySavings).toBe(0);
    expect(result.flag).toBe("efficient");
  });
});

describe("flagFor", () => {
  it("uses monthly savings: under $50 efficient, over $1,000 high", () => {
    expect(flagFor(49.99)).toBe("efficient");
    expect(flagFor(50)).toBe("normal");
    expect(flagFor(1_000)).toBe("normal");
    expect(flagFor(1_000.01)).toBe("high");
  });
});
