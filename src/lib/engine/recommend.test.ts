import { describe, expect, it } from "vitest";
import { CATALOG, getModel } from "@/lib/pricing/catalog";
import { chooseDowngrade, rankCandidates } from "./recommend";
import type { TierTable, WorkloadLine } from "./types";

/**
 * A small fixture tier table so these tests don't depend on the real
 * MODEL_TIERS data, which will change as placements are researched.
 */
const tiers: TierTable = {
  chat: {
    "anthropic/claude-fable-5-2": "frontier",
    "anthropic/claude-opus-5-6": "frontier",
    "anthropic/claude-sonnet-5-6": "strong",
    "google/gemini-3.8-flash": "strong",
    "openai/gpt-4o-mini": "strong", // legacy: must never be recommended
    "groq/qwen3.8-27b": "strong", // preview: must never be recommended
    "anthropic/claude-haiku-5-5": "workable",
    "groq/gpt-oss-20b": "workable",
  },
  extraction: {},
  summarisation: {},
  code: {},
  rag: {},
  agentic: {},
};

const opus = getModel("anthropic/claude-opus-5-6");

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    modelId: opus.id,
    requestsPerMonth: 10_000,
    inputTokens: 2_000,
    outputTokens: 500,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0,
    deferrableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    ...overrides,
  };
}

describe("chooseDowngrade", () => {
  it("picks the cheapest model whose tier meets 'good enough'", () => {
    // Opus today: 10k x (2,000 x $4 + 500 x $20) / 1M = $180
    // Gemini 3.8 Flash: 10k x (2,000 x $0.75 + 500 x $3.75) / 1M = $33.75
    const result = chooseDowngrade(line(), opus, CATALOG, tiers);
    expect(result.target?.id).toBe("google/gemini-3.8-flash");
    expect(result.currentCost).toBeCloseTo(180, 6);
    expect(result.saving).toBeCloseTo(146.25, 6);
    expect(result.topOptions.map((c) => c.model.id)).toEqual([
      "google/gemini-3.8-flash",
      "anthropic/claude-sonnet-5-6",
      "anthropic/claude-opus-5-6",
    ]);
  });

  it("never recommends a 'strong' model when the user needs frontier quality", () => {
    const result = chooseDowngrade(line({ quality: "frontier" }), opus, CATALOG, tiers);
    expect(result.target).toBeNull();
    expect(result.saving).toBe(0);
    for (const option of result.topOptions) expect(option.tier).toBe("frontier");
  });

  it("allows 'workable' models only when the user asks for the cheapest that works", () => {
    // Haiku 5.5: 10k x (2,000 x $0.10 + 500 x $0.50) / 1M = $4.50
    const result = chooseDowngrade(line({ quality: "cheapest" }), opus, CATALOG, tiers);
    expect(result.target?.id).toBe("anthropic/claude-haiku-5-5");
    expect(result.costAfter).toBeCloseTo(4.5, 6);
  });
});

describe("rankCandidates", () => {
  it("skips legacy and preview models even when they are cheaper", () => {
    // GPT-4o mini would cost $6/month here, far below Gemini 3.8 Flash.
    const ids = rankCandidates(line(), CATALOG, tiers).map((c) => c.model.id);
    expect(ids).not.toContain("openai/gpt-4o-mini");
    expect(ids).not.toContain("groq/qwen3.8-27b");
  });
});

describe("chooseDowngrade: why a line stays", () => {
  it("says so when the current model is legacy, not that it is the cheapest valid option", () => {
    // GPT-4o mini costs $6/month here; every current model that qualifies costs more.
    const mini = getModel("openai/gpt-4o-mini");
    const result = chooseDowngrade(line({ modelId: mini.id }), mini, CATALOG, tiers);
    expect(result.target).toBeNull();
    expect(result.reason).toMatch(/is a legacy model/);
  });

  it("says so when the current model is below the quality bar", () => {
    // Haiku is only "workable" for chat; the cheapest "strong" option costs more.
    const haiku = getModel("anthropic/claude-haiku-5-5");
    const result = chooseDowngrade(line({ modelId: haiku.id }), haiku, CATALOG, tiers);
    expect(result.target).toBeNull();
    expect(result.reason).toMatch(/rated "workable" for this task, below your quality bar/);
  });
});
