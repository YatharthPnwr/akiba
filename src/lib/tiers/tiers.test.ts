import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runEngine } from "@/lib/engine";
import { CATALOG } from "@/lib/pricing/catalog";
import { renderModelTiers } from "./render-tiers";
import {
  EVIDENCE,
  FRONTIER_MIN,
  PLACEMENTS,
  TASK_THRESHOLDS,
  TIERS,
  placeModel,
  tierFromScore,
  type ModelEvidence,
} from "./tiers";

describe("tier data", () => {
  it("covers every current catalog model, and only catalog models", () => {
    const ids = new Set(CATALOG.map((m) => m.id));
    for (const e of EVIDENCE) expect(ids.has(e.modelId)).toBe(true);
    const tiered = new Set(EVIDENCE.map((e) => e.modelId));
    for (const m of CATALOG.filter((x) => !x.legacy && !x.preview)) expect(tiered.has(m.id)).toBe(true);
    expect(tiered.size).toBe(EVIDENCE.length);
  });

  it("never tiers a legacy or preview model, so they are never recommended", () => {
    for (const m of CATALOG.filter((x) => x.legacy || x.preview)) {
      for (const task of Object.keys(TIERS) as (keyof typeof TIERS)[]) expect(TIERS[task][m.id]).toBeUndefined();
    }
  });

  it("asks more of a model for harder tasks", () => {
    const { agentic, code, chat, rag, summarisation, extraction } = TASK_THRESHOLDS;
    for (const t of Object.values(TASK_THRESHOLDS)) expect(t.strong).toBeLessThan(FRONTIER_MIN);
    expect(agentic.strong).toBeGreaterThanOrEqual(code.strong);
    expect(code.strong).toBeGreaterThanOrEqual(chat.strong);
    expect(chat).toEqual(rag);
    expect(chat.strong).toBeGreaterThanOrEqual(summarisation.strong);
    expect(summarisation).toEqual(extraction);
  });

  it("turns a score into a tier with the task's thresholds", () => {
    expect(tierFromScore(54, "agentic")).toBe("frontier");
    expect(tierFromScore(52, "agentic")).toBe("strong");
    expect(tierFromScore(34, "agentic")).toBe("workable");
    expect(tierFromScore(24, "agentic")).toBe("unsuitable");
    expect(tierFromScore(24, "extraction")).toBe("workable");
  });
});

describe("placeModel", () => {
  const scored: ModelEvidence[] = [
    { modelId: "a", sourceName: "A", index: 50, gdpvalElo: 1800 },
    { modelId: "b", sourceName: "B", index: 30, gdpvalElo: 1400 },
  ];

  it("uses the published index when there is one", () => {
    expect(placeModel(scored[0], scored)).toEqual({ modelId: "a", basis: "measured", score: 50 });
  });

  it("estimates from the scored model with the nearest GDPval Elo", () => {
    const p = placeModel({ modelId: "c", sourceName: "C", gdpvalElo: 1450 }, scored);
    expect(p).toEqual({ modelId: "c", basis: "estimated", score: 30, estimatedFrom: "b" });
  });

  it("falls back to judgment when the Elo is far from every scored model, or missing", () => {
    expect(placeModel({ modelId: "d", sourceName: "D", gdpvalElo: 600 }, scored).basis).toBe("judgment");
    expect(placeModel({ modelId: "e", sourceName: "E" }, scored).basis).toBe("judgment");
  });

  it("never rates a judgment placement above workable", () => {
    for (const p of PLACEMENTS.filter((x) => x.basis === "judgment")) {
      for (const task of Object.keys(TIERS) as (keyof typeof TIERS)[]) {
        expect(["workable", "unsuitable"]).toContain(TIERS[task][p.modelId]);
      }
    }
  });
});

describe("the engine with the real tiers", () => {
  it("prices a line by default without any fixture", () => {
    const result = runEngine([
      {
        id: "support",
        modelId: "anthropic/claude-opus-5-5",
        requestsPerMonth: 50_000,
        inputTokens: 1_500,
        outputTokens: 300,
        taskType: "chat",
        quality: "good_enough",
        cachedPrefixShare: 0.6,
        deferrableShare: 0,
        alreadyCaching: false,
        alreadyBatching: false,
      },
    ]);
    expect(result.totals.optimisedMonthly).toBeLessThan(result.totals.currentMonthly);
  });
});

describe("MODEL_TIERS.md", () => {
  it("is up to date with the tier data (run `pnpm tiers:docs` if this fails)", () => {
    const onDisk = readFileSync(new URL("../../../MODEL_TIERS.md", import.meta.url), "utf8");
    expect(onDisk).toBe(renderModelTiers());
  });
});
