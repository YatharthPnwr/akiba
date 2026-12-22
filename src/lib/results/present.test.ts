import { describe, expect, it } from "vitest";
import { LEVER_ORDER } from "@/lib/engine";
import {
  chartSummary,
  describeSaving,
  divergingBars,
  savingsShare,
  signedSaving,
} from "./present";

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
