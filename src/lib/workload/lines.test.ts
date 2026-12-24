import { describe, expect, it } from "vitest";
import { LEVER_ORDER, optimiseLine } from "@/lib/engine";
import { workloadLineSchema } from "@/lib/engine/schema";
import { STARTER_WORKLOAD, WALKTHROUGH_LINE } from "./lines";

describe("example workloads", () => {
  it("are valid lines", () => {
    for (const line of [...STARTER_WORKLOAD, WALKTHROUGH_LINE]) {
      expect(workloadLineSchema.safeParse(line).success).toBe(true);
    }
  });

  it("the How it works bill saves something at every step", () => {
    // If a price change breaks this, pick another line: the page draws one bar per step.
    const result = optimiseLine(WALKTHROUGH_LINE);
    expect(result.steps.map((s) => s.lever)).toEqual([...LEVER_ORDER]);
    for (const step of result.steps) {
      expect(step.saving / result.currentMonthly, step.lever).toBeGreaterThan(0.02);
    }
    expect(result.finalState.segments).toHaveLength(2);
  });
});
