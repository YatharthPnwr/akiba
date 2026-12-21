import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/pricing/catalog";
import { optimiseLine, runEngine, type EngineContext } from "./index";
import { METERLINE_COMMIT_DISCOUNT } from "./plan";
import { TASK_TYPES, type Tier, type TierTable, type WorkloadLine } from "./types";

/**
 * Property tests: instead of a few hand-picked examples, fast-check generates
 * 1,000 random workload lines (and random tier tables) and checks that rules
 * which must always hold do hold. If one fails, fast-check shrinks the input
 * to the smallest line that breaks it and prints it.
 */

const RUNS = 1_000;
const MODEL_IDS = CATALOG.map((m) => m.id);

const tierArb: fc.Arbitrary<Tier> = fc.constantFrom("frontier", "strong", "workable", "unsuitable");

/** Any tier for any (task, model): the rules must hold whatever MODEL_TIERS says. */
const tiersArb: fc.Arbitrary<TierTable> = fc.record(
  Object.fromEntries(
    TASK_TYPES.map((task) => [task, fc.record(Object.fromEntries(MODEL_IDS.map((id) => [id, tierArb])))]),
  ),
) as fc.Arbitrary<TierTable>;

const share = fc.double({ min: 0, max: 1, noNaN: true });

/** Any line the form could produce, on any catalog model, legacy and preview included. */
const lineArb: fc.Arbitrary<WorkloadLine> = fc.record(
  {
    id: fc.constant("line"),
    modelId: fc.constantFrom(...MODEL_IDS),
    requestsPerMonth: fc.integer({ min: 0, max: 10_000_000 }),
    inputTokens: fc.integer({ min: 1, max: 200_000 }),
    outputTokens: fc.integer({ min: 1, max: 20_000 }),
    taskType: fc.constantFrom(...TASK_TYPES),
    quality: fc.constantFrom("frontier", "good_enough", "cheapest"),
    cachedPrefixShare: share,
    deferrableShare: share,
    alreadyCaching: fc.boolean(),
    alreadyBatching: fc.boolean(),
    easyShare: share,
  },
  { requiredKeys: [
    "id", "modelId", "requestsPerMonth", "inputTokens", "outputTokens", "taskType", "quality",
    "cachedPrefixShare", "deferrableShare", "alreadyCaching", "alreadyBatching",
  ] }, // easyShare is optional, so some lines use the task-type default
);

/** Money can reach millions of dollars, so compare with a relative tolerance. */
function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}

describe("engine properties (1,000 random lines each)", () => {
  it("never double counts: the lever savings add up exactly to current - optimised", async () => {
    await fc.assert(
      fc.property(lineArb, tiersArb, (line, tiers) => {
        const r = optimiseLine(line, { catalog: CATALOG, tiers });
        const sum = r.steps.reduce((total, s) => total + s.saving, 0);
        expect(close(sum, r.currentMonthly - r.optimisedMonthly)).toBe(true);
        // ...because every step starts exactly where the previous one ended.
        expect(close(r.steps[0].before, r.currentMonthly)).toBe(true);
        for (let i = 1; i < r.steps.length; i++) expect(r.steps[i].before).toBe(r.steps[i - 1].after);
        expect(r.steps.at(-1)!.after).toBe(r.optimisedMonthly);
      }),
      { numRuns: RUNS },
    );
  });

  it("never recommends a plan that costs more than staying put with Meterline's discount", async () => {
    await fc.assert(
      fc.property(lineArb, tiersArb, (line, tiers) => {
        const r = optimiseLine(line, { catalog: CATALOG, tiers });
        expect(Number.isFinite(r.optimisedMonthly)).toBe(true);
        expect(r.optimisedMonthly).toBeGreaterThanOrEqual(0);
        const stayWithCommit = r.currentMonthly * (1 - METERLINE_COMMIT_DISCOUNT);
        expect(r.optimisedMonthly <= stayWithCommit || close(r.optimisedMonthly, stayWithCommit)).toBe(true);
      }),
      { numRuns: RUNS },
    );
  });

  it("claims nothing for a lever the line already uses, and applies the commit last", async () => {
    await fc.assert(
      fc.property(lineArb, tiersArb, (line, tiers) => {
        const r = optimiseLine(line, { catalog: CATALOG, tiers });
        const step = (k: string) => r.steps.find((s) => s.lever === k)!;
        if (line.alreadyCaching) expect(step("caching").saving).toBe(0);
        if (line.alreadyBatching) expect(step("batch").saving).toBe(0);
        const commit = r.steps.at(-1)!;
        expect(commit.lever).toBe("commit");
        expect(close(commit.after, commit.before * (1 - METERLINE_COMMIT_DISCOUNT))).toBe(true);
      }),
      { numRuns: RUNS },
    );
  });

  it("ends every line on a valid plan: shares add up to 1", async () => {
    await fc.assert(
      fc.property(lineArb, tiersArb, (line, tiers) => {
        const { finalState } = optimiseLine(line, { catalog: CATALOG, tiers });
        const total = finalState.segments.reduce((sum, s) => sum + s.share, 0);
        expect(close(total, 1)).toBe(true);
        for (const s of finalState.segments) expect(s.share).toBeGreaterThan(0);
      }),
      { numRuns: RUNS },
    );
  });

  it("totals a whole workload as the sum of its lines and levers", async () => {
    await fc.assert(
      fc.property(fc.array(lineArb, { maxLength: 5 }), tiersArb, (lines, tiers) => {
        const ctx: EngineContext = { catalog: CATALOG, tiers };
        const { totals, lines: results } = runEngine(lines, ctx);
        const byLever = Object.values(totals.byLever).reduce((a, b) => a + b, 0);
        const perLine = results.reduce((a, r) => a + r.monthlySavings, 0);
        expect(close(byLever, totals.monthlySavings)).toBe(true);
        expect(close(perLine, totals.monthlySavings)).toBe(true);
        expect(close(totals.annualSavings, totals.monthlySavings * 12)).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
