import { describe, expect, it } from "vitest";
import { LEVER_ORDER } from "@/lib/engine";
import {
  chartSummary,
  describeSaving,
  divergingBars,
  roundToTotal,
  savingsShare,
  signedSaving,
  tradeOff,
} from "./present";
import { getModel } from "@/lib/pricing/catalog";
import { STARTER_WORKLOAD } from "@/lib/workload/lines";

describe("divergingBars", () => {
  it("puts zero at the left edge when nothing adds cost", () => {
    const { baselinePct, bars } = divergingBars([90, 45, 0]);
    expect(baselinePct).toBe(0);
    expect(bars[0]).toEqual({ startPct: 0, widthPct: 100 });
    expect(bars[1]).toEqual({ startPct: 0, widthPct: 50 });
    expect(bars[2]).toEqual({ startPct: 0, widthPct: 0 });
  });

  it("shares one scale between savings and added cost", () => {
    // -25 added cost, +75 saving: the span is 100, so zero sits at 25%.
    const { baselinePct, bars } = divergingBars([-25, 75]);
    expect(baselinePct).toBe(25);
    expect(bars[0]).toEqual({ startPct: 0, widthPct: 25 });
    expect(bars[1]).toEqual({ startPct: 25, widthPct: 75 });
  });

  it("draws nothing when every value is zero", () => {
    expect(divergingBars([0, 0]).bars).toEqual([
      { startPct: 0, widthPct: 0 },
      { startPct: 0, widthPct: 0 },
    ]);
  });
});

describe("saving labels", () => {
  it("says whether a step saves or adds cost", () => {
    expect(describeSaving(90.4)).toBe("saves $90 a month");
    expect(describeSaving(-12)).toBe("adds $12 a month");
    expect(describeSaving(1e-10)).toBe("no change");
    expect(signedSaving(90)).toBe("+$90");
    expect(signedSaving(-12)).toBe("-$12");
    expect(signedSaving(0)).toBe("$0");
  });

  it("gives no share when today's bill is zero", () => {
    expect(savingsShare(0, 0)).toBeNull();
    expect(savingsShare(200, 50)).toBe(0.25);
  });

  it("summarises every lever for screen readers", () => {
    const summary = chartSummary(
      { downgrade: -12, routing: 0, caching: 40, batch: 0, commit: 20 },
      LEVER_ORDER,
    );
    expect(summary).toContain("Cheaper model adds $12 a month");
    expect(summary).toContain("Prompt caching saves $40 a month");
    expect(summary).toContain("Route easy requests no change");
  });
});

describe("tradeOff", () => {
  const line = STARTER_WORKLOAD[0]; // A chat line on Claude Sonnet 5.6.
  const tiers = {
    chat: { "anthropic/claude-sonnet-5-6": "frontier" as const },
    extraction: {},
    summarisation: {},
    code: {},
    rag: {},
    agentic: {},
  };
  const other = getModel("deepseek/deepseek-flash");

  it("says when a cheaper model is rated lower and needs a new provider", () => {
    const text = tradeOff(line, { model: other, tier: "strong" }, tiers);
    expect(text).toContain("Rated below Claude Sonnet 5.6 (Strong, not Frontier)");
    expect(text).toContain("Means moving to DeepSeek");
  });

  it("doesn't call a retired model unsuitable just because it has no rating", () => {
    const text = tradeOff({ ...line, modelId: "anthropic/claude-sonnet-5-5" }, { model: other, tier: "strong" }, tiers);
    expect(text).toBe("Means moving to DeepSeek, so test your prompts there first.");
  });

  it("recognises the model already in use", () => {
    const text = tradeOff(line, { model: getModel(line.modelId), tier: "frontier" }, tiers);
    expect(text).toMatch(/^What you use today/);
  });
});

describe("roundToTotal", () => {
  it("makes printed parts add up to the printed total", () => {
    // Rounded one by one these are 0.33 + 0.33 + 0.33 = 0.99.
    expect(roundToTotal([1 / 3, 1 / 3, 1 / 3], 1)).toEqual([0.34, 0.33, 0.33]);
  });

  it("puts the leftover cent on the largest part and leaves exact parts alone", () => {
    expect(roundToTotal([10.004, 2.004, 1.004], 13.012)).toEqual([10.01, 2, 1]);
    expect(roundToTotal([5, 2.5], 7.5)).toEqual([5, 2.5]);
    expect(roundToTotal([], 0)).toEqual([]);
  });
});
