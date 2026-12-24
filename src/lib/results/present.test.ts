import { describe, expect, it } from "vitest";
import { LEVER_ORDER, runEngine } from "@/lib/engine";
import {
  billChange,
  chartSummary,
  describeSaving,
  keepReason,
  modelsBeforeAndAfter,
  planNodes,
  receiptLevers,
  roundToTotal,
  savingsShare,
  shortName,
  staircase,
  tradeOff,
  tradeOffTags,
  waterfall,
} from "./present";
import type { LeverKey } from "@/lib/engine/types";
import { getModel } from "@/lib/pricing/catalog";
import { STARTER_WORKLOAD } from "@/lib/workload/lines";

describe("waterfall", () => {
  const totals = (byLever: Partial<Record<LeverKey, number>>, currentMonthly: number) => {
    const all = { downgrade: 0, routing: 0, caching: 0, batch: 0, commit: 0, ...byLever };
    const monthlySavings = Object.values(all).reduce((sum, v) => sum + v, 0);
    return { currentMonthly, optimisedMonthly: currentMonthly - monthlySavings, monthlySavings, annualSavings: monthlySavings * 12, byLever: all };
  };

  it("starts each bar where the last step left the bill", () => {
    const rows = waterfall(totals({ downgrade: 60, caching: 20 }, 100));
    expect(rows.map((r) => [r.key, r.startPct, r.widthPct])).toEqual([
      ["today", 0, 100],
      ["downgrade", 40, 60],
      ["routing", 40, 0],
      ["caching", 20, 20],
      ["batch", 20, 0],
      ["commit", 20, 0],
      ["after", 0, 20],
    ]);
  });

  it("makes room for a step that adds cost", () => {
    // 100 -> 125 -> 25: the track has to fit the 125 in the middle.
    const rows = waterfall(totals({ downgrade: -25, caching: 100 }, 100));
    expect(rows[0]).toMatchObject({ key: "today", widthPct: 80 });
    expect(rows[1]).toMatchObject({ key: "downgrade", value: -25, startPct: 80, widthPct: 20 });
    expect(rows[3]).toMatchObject({ key: "caching", startPct: 20, widthPct: 80 });
  });

  it("walks the bill down in steps, and leaves out the ones that change nothing", () => {
    // 100 -> 125 -> 45 -> 36: a step up is drawn on top of what was there before it.
    const stairs = staircase(totals({ downgrade: -25, caching: 80, commit: 9 }, 100));
    expect(stairs.map((s) => [s.key, s.bill, s.saving, s.solidPct, s.changePct].map((v) => (typeof v === "number" ? Math.round(v) : v)))).toEqual([
      ["today", 100, 0, 80, 0],
      ["downgrade", 125, -25, 80, 20],
      ["caching", 45, 80, 36, 64],
      ["commit", 36, 9, 29, 7],
      ["after", 36, 0, 29, 0],
    ]);
  });

  it("draws nothing for an empty bill", () => {
    expect(waterfall(totals({}, 0)).every((r) => r.widthPct === 0)).toBe(true);
  });
});

describe("saving labels", () => {
  it("says whether a step saves or adds cost", () => {
    expect(describeSaving(90.4)).toBe("saves $90 a month");
    expect(describeSaving(-12)).toBe("adds $12 a month");
    expect(describeSaving(1e-10)).toBe("no change");
    expect(billChange(90)).toBe("−$90");
    expect(billChange(-12)).toBe("+$12");
    expect(billChange(0)).toBe("$0");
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

describe("keepReason", () => {
  const line = { ...STARTER_WORKLOAD[0], quality: "good_enough" as const };
  const rated = (tier: "strong" | "workable") => ({
    chat: { [line.modelId]: tier },
    extraction: {},
    summarisation: {},
    code: {},
    rag: {},
    agentic: {},
  });

  it("gives the small saving as the reason to stay, instead of naming a switch", () => {
    expect(keepReason(line, { monthlySavings: 0.73 }, rated("strong"))).toBe(
      "The cheapest plan would save $0.73 a month, which isn't worth the work.",
    );
    expect(keepReason(line, { monthlySavings: 0 }, rated("strong"))).toBe("There is nothing to save here.");
  });

  it("keeps a good price apart from a low quality rating", () => {
    // Reported in an interview on 24 Dec: "unsuitable" and "already efficient" on one page.
    const text = keepReason(line, { monthlySavings: 0.73 }, rated("workable"));
    expect(text).toMatch(/about the price only/);
    expect(text).toMatch(/below your quality bar/);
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

describe("receiptLevers", () => {
  it("adds up to the printed totals and leaves out levers that save nothing", () => {
    // The live report where the page said $2,803.79 and the share image $2,803.80.
    const chat = { ...STARTER_WORKLOAD[0], requestsPerMonth: 240_000, inputTokens: 2_100, outputTokens: 250, cachedPrefixShare: 0.7 };
    const { totals } = runEngine([
      chat,
      { ...chat, id: "calls", modelId: "openai/gpt-4o", requestsPerMonth: 150_000, inputTokens: 3_150, outputTokens: 200, taskType: "summarisation", cachedPrefixShare: 0, deferrableShare: 1 },
    ]);
    const cents = (n: number) => Math.round(n * 100);
    const rows = receiptLevers(totals);
    expect(rows.reduce((sum, r) => sum + cents(r.saving), 0)).toBe(cents(totals.currentMonthly) - cents(totals.optimisedMonthly));
    expect(rows.map((r) => r.key)).not.toContain("routing");
    expect(rows.every((r) => r.saving !== 0)).toBe(true);
  });
});

describe("plan pictures", () => {
  it("shows one node for a switch and two when easy requests are routed", () => {
    const [switched] = runEngine([STARTER_WORKLOAD[0]]).lines;
    expect(planNodes(switched)).toMatchObject([{ share: 1, role: "all" }]);

    const segments = [
      { modelId: "anthropic/claude-opus-5-6", share: 0.4 },
      { modelId: "anthropic/claude-haiku-5-5", share: 0.6 },
    ] as const;
    const nodes = planNodes({ finalState: { segments, caching: false, batching: false, commit: true } });
    expect(nodes.map((n) => [n.model.name, n.share, n.role])).toEqual([
      ["Claude Opus 5.6", 0.4, "rest"],
      ["Claude Haiku 5.5", 0.6, "easy"],
    ]);
  });

  it("lists each model once, and only crosses out the ones no line uses any more", () => {
    const small = { ...STARTER_WORKLOAD[0], id: "small", requestsPerMonth: 1_000 };
    const big = { ...STARTER_WORKLOAD[0], id: "big", modelId: "openai/gpt-4o", requestsPerMonth: 500_000 };
    const twin = { ...big, id: "twin" };
    const lines = [small, big, twin];
    const { before, after } = modelsBeforeAndAfter(lines, runEngine(lines));
    // The biggest bill comes first, whatever order the lines are in.
    expect(before.map((b) => b.model.id)).toEqual(["openai/gpt-4o", small.modelId]);
    expect(new Set(after.map((m) => m.id)).size).toBe(after.length);
    for (const { model, gone } of before) expect(gone).toBe(!after.some((m) => m.id === model.id));

    const plan = { lineId: "small", currentMonthly: 1, finalState: { segments: [{ modelId: small.modelId, share: 1 }], caching: false, batching: false, commit: true } };
    const kept = modelsBeforeAndAfter([small], { lines: [plan] } as unknown as Parameters<typeof modelsBeforeAndAfter>[1]);
    expect(kept.before.map((b) => b.gone)).toEqual([false]);
  });

  it("leaves the maker out of a name that sits next to its logo", () => {
    expect(["anthropic/claude-sonnet-5-6", "openai/gpt-4o", "groq/gpt-oss-120b"].map((id) => shortName(getModel(id)))).toEqual([
      "Sonnet 5.6",
      "GPT-4o",
      "GPT OSS 120B",
    ]);
  });

  it("tags each option with the same trade-off the sentence describes", () => {
    const line = STARTER_WORKLOAD[0]; // Claude Sonnet 5.6, chat.
    const labels = (id: string, tier: "strong" | "frontier") =>
      tradeOffTags(line, { model: getModel(id), tier }).map((t) => t.label);
    expect(labels("deepseek/deepseek-flash", "strong")).toEqual(["Lower quality", "New provider"]);
    expect(labels("anthropic/claude-opus-5-6", "frontier")).toEqual(["Same quality", "Same provider"]);
    expect(labels("anthropic/claude-sonnet-5-6", "frontier")).toEqual(["In use today"]);
    // A legacy model has no rating to compare with.
    const legacy = { ...line, modelId: "openai/gpt-4o" };
    expect(tradeOffTags(legacy, { model: getModel("anthropic/claude-haiku-5-5"), tier: "strong" }).map((t) => t.label)).toEqual(["New provider"]);
  });
});
