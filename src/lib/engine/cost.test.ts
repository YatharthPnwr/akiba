import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/catalog";
import { canCache, currentMonthlyCost, monthlyCost } from "./cost";
import type { WorkloadLine } from "./types";

/** 10k requests/month, 2,000 input + 500 output tokens each. */
function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    modelId: "anthropic/claude-sonnet-5-5",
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

const sonnet = getModel("anthropic/claude-sonnet-5-5"); // $2 in / $10 out
const flash = getModel("google/gemini-3.8-flash"); // 4,096-token cache minimum
const gptOss = getModel("groq/gpt-oss-120b"); // batch does not stack with cache
const deepseek = getModel("deepseek/deepseek-v4-pro"); // no batch API

describe("monthlyCost", () => {
  it("prices a plain line at list price", () => {
    // 10k x (2,000 x $2 + 500 x $10) / 1M = $90
    const cost = monthlyCost(line(), sonnet, { useCache: false, useBatch: false });
    expect(cost).toBeCloseTo(90, 6);
  });

  it("prices the repeated prefix with the provider's cache read and write prices", () => {
    // Prefix = 1,000 tokens at 0.9 x $0.10 (read) + 0.1 x $2.50 (write) = $0.34/M
    // Input = 1,000 x $2 + 1,000 x $0.34 = 2,340; output 5,000 -> $73.40
    const cost = monthlyCost(line({ cachedPrefixShare: 0.5 }), sonnet, {
      useCache: true,
      useBatch: false,
    });
    expect(cost).toBeCloseTo(73.4, 6);
  });

  it("gives no caching saving when the prefix is below the provider's minimum", () => {
    const l = line({ modelId: flash.id, cachedPrefixShare: 0.5 }); // 1,000 < 4,096
    expect(canCache(l, flash)).toBe(false);
    const withCache = monthlyCost(l, flash, { useCache: true, useBatch: false });
    const without = monthlyCost(l, flash, { useCache: false, useBatch: false });
    expect(withCache).toBeCloseTo(without, 9);
    expect(without).toBeCloseTo(33.75, 6);
  });

  it("discounts only the deferrable share, and stacks cache + batch where allowed", () => {
    // Sync request 7,340; batch request (2,340 + 5,000) x 0.5 = 3,670
    // 0.6 x 7,340 + 0.4 x 3,670 = 5,872 -> $58.72
    const cost = monthlyCost(
      line({ cachedPrefixShare: 0.5, deferrableShare: 0.4 }),
      sonnet,
      { useCache: true, useBatch: true },
    );
    expect(cost).toBeCloseTo(58.72, 6);
  });

  it("drops the cache price inside batch when the provider says they don't stack", () => {
    // Groq: sync = 1,000 x $0.33 + 1,000 x (0.9 x $0.165 + 0.1 x $0.33) + 500 x $0.71 = 866.5
    // batch = (2,000 x $0.33 + 355) x 0.5 = 507.5  (no cache price in batch)
    // 0.6 x 866.5 + 0.4 x 507.5 = 722.9 -> $7.229
    const cost = monthlyCost(
      line({ modelId: gptOss.id, cachedPrefixShare: 0.5, deferrableShare: 0.4 }),
      gptOss,
      { useCache: true, useBatch: true },
    );
    expect(cost).toBeCloseTo(7.229, 6);
  });

  it("ignores the batch lever for providers without a batch API", () => {
    const l = line({ modelId: deepseek.id, deferrableShare: 1 });
    expect(monthlyCost(l, deepseek, { useCache: false, useBatch: true })).toBeCloseTo(
      monthlyCost(l, deepseek, { useCache: false, useBatch: false }),
      9,
    );
  });
});

describe("currentMonthlyCost", () => {
  it("counts levers the line already uses, so they can't be claimed as savings later", () => {
    const l = line({ cachedPrefixShare: 0.5, alreadyCaching: true });
    expect(currentMonthlyCost(l, sonnet)).toBeCloseTo(73.4, 6);
  });
});
