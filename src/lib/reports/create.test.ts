import { describe, expect, it } from "vitest";
import { runEngine } from "@/lib/engine";
import { STARTER_WORKLOAD } from "@/lib/workload/lines";
import { ENGINE_VERSION, PRICING_VERSION } from "@/lib/versions";
import { createReport, newSlug, SLUG_PATTERN, type NewReport } from "./create";

function fakeStore() {
  const saved: NewReport[] = [];
  return { saved, insert: async (r: NewReport) => void saved.push(r) };
}

describe("createReport", () => {
  it("stores the workload with the result computed on the server", async () => {
    const store = fakeStore();
    const out = await createReport({ lines: STARTER_WORKLOAD }, store.insert, () => "abcdefghijkl");

    expect(out).toMatchObject({ ok: true, slug: "abcdefghijkl" });
    expect(store.saved).toHaveLength(1);
    expect(store.saved[0].result).toEqual(runEngine(STARTER_WORKLOAD));
    expect(store.saved[0].pricingVersion).toBe(PRICING_VERSION);
    expect(store.saved[0].engineVersion).toBe(ENGINE_VERSION);
  });

  it("ignores savings numbers sent by the browser", async () => {
    const store = fakeStore();
    const forged = { lines: STARTER_WORKLOAD, result: { totals: { annualSavings: 1e9 } } };
    await createReport(forged, store.insert);
    expect(store.saved[0].result.totals.annualSavings).toBe(runEngine(STARTER_WORKLOAD).totals.annualSavings);
  });

  it("rejects an invalid workload and stores nothing", async () => {
    const store = fakeStore();
    const bad = [{ ...STARTER_WORKLOAD[0], modelId: "gpt-7-ultra" }];
    for (const body of [{ lines: bad }, { lines: [] }, null, "junk", {}]) {
      const out = await createReport(body, store.insert);
      expect(out.ok).toBe(false);
    }
    expect(store.saved).toHaveLength(0);
  });
});

describe("newSlug", () => {
  it("makes 12-character URL-safe slugs that differ", () => {
    const slugs = new Set(Array.from({ length: 200 }, newSlug));
    expect(slugs.size).toBe(200);
    for (const s of slugs) expect(s).toMatch(SLUG_PATTERN);
  });
});
