import { describe, expect, it } from "vitest";
import { runEngine } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { newLine, STARTER_WORKLOAD } from "@/lib/workload/lines";
import { badgeData } from "./badge";

const ISSUED = new Date("2026-12-22T10:00:00Z");

describe("badgeData", () => {
  it("leads with annual savings and shows the model swap", () => {
    const lines = [...STARTER_WORKLOAD];
    const result = runEngine(lines);
    const badge = badgeData(result, lines, ISSUED);

    expect(result.flag).not.toBe("efficient");
    expect(badge.efficient).toBe(false);
    expect(badge.headline).toMatch(/^\$[\d,]+$/);
    expect(badge.swap.from).toBe("anthropic/claude-sonnet-5-6");
    expect(badge.swap.to).toHaveLength(1);
    expect(badge.swap.to[0]).not.toBe(badge.swap.from);
    expect(badge.left).toBeCloseTo(result.totals.optimisedMonthly / result.totals.currentMonthly);
    expect(badge.workload).toBe("Support chatbot");
    expect(badge.issued).toBe("22 Dec 2026");
  });

  it("shows spend instead of savings for an efficient workload", () => {
    const tiny: WorkloadLine = { ...newLine("a"), requestsPerMonth: 100 };
    const result = runEngine([tiny]);
    const badge = badgeData(result, [tiny], ISSUED);

    expect(result.flag).toBe("efficient");
    expect(badge.efficient).toBe(true);
    expect(badge.headlineCaption).toMatch(/already well spent/);
  });

  it("never crosses out a model it tells you to keep", () => {
    const tiny: WorkloadLine = { ...newLine("a"), requestsPerMonth: 900 };
    const result = runEngine([tiny]);
    // The engine does find a cheaper model here. It just isn't worth the move.
    expect(result.lines[0].finalState.segments[0].modelId).not.toBe(tiny.modelId);
    expect(badgeData(result, [tiny], ISSUED).swap).toEqual({ from: tiny.modelId, to: [tiny.modelId] });
  });

  it("summarises several lines and handles a zero bill", () => {
    const zero: WorkloadLine = { ...newLine("a"), label: "Search", requestsPerMonth: 0 };
    const lines = [zero, newLine("b"), newLine("c")];
    const badge = badgeData(runEngine(lines), lines, ISSUED);
    expect(badge.workload).toBe("Search +2 more");

    const onlyZero = badgeData(runEngine([zero]), [zero], ISSUED);
    expect(onlyZero.cut).toBe("—");
    expect(onlyZero.left).toBe(1);
  });
});
