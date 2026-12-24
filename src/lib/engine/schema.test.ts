import { describe, expect, it } from "vitest";
import { LIMITS, parseWorkload } from "./schema";
import type { WorkloadLine } from "./types";

const valid: WorkloadLine = {
  id: "support",
  label: "Support bot",
  modelId: "anthropic/claude-opus-5-6",
  requestsPerMonth: 50_000,
  inputTokens: 1_500,
  outputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.6,
  deferrableShare: 0,
  alreadyCaching: false,
  alreadyBatching: false,
};

/** Parse one line with some fields changed, and return the problem paths. */
function issuesFor(overrides: Record<string, unknown>): string[] {
  const result = parseWorkload([{ ...valid, ...overrides }]);
  return result.ok ? [] : result.issues.map((i) => i.path);
}

describe("parseWorkload", () => {
  it("accepts a valid workload and returns it unchanged", () => {
    const result = parseWorkload([valid, { ...valid, id: "tagger", easyShare: 0.5 }]);
    expect(result).toEqual({ ok: true, lines: [valid, { ...valid, id: "tagger", easyShare: 0.5 }] });
  });

  it("rejects a model id that is not in the catalog", () => {
    // The LLM intake could invent one; the engine would throw on it.
    expect(issuesFor({ modelId: "openai/gpt-7-ultra" })).toEqual(["0.modelId"]);
    const result = parseWorkload([{ ...valid, modelId: "openai/gpt-7-ultra" }]);
    expect(!result.ok && result.issues[0].message).toBe("Unknown model: pick one from the list.");
  });

  it("rejects numbers out of range", () => {
    expect(issuesFor({ requestsPerMonth: -1 })).toEqual(["0.requestsPerMonth"]);
    expect(issuesFor({ requestsPerMonth: LIMITS.requestsPerMonth + 1 })).toEqual(["0.requestsPerMonth"]);
    expect(issuesFor({ inputTokens: 0 })).toEqual(["0.inputTokens"]);
    expect(issuesFor({ outputTokens: LIMITS.outputTokens + 1 })).toEqual(["0.outputTokens"]);
    expect(issuesFor({ cachedPrefixShare: 1.5 })).toEqual(["0.cachedPrefixShare"]);
    expect(issuesFor({ deferrableShare: -0.1 })).toEqual(["0.deferrableShare"]);
    expect(issuesFor({ easyShare: 2 })).toEqual(["0.easyShare"]);
  });

  it("rejects values that are not real numbers", () => {
    expect(issuesFor({ requestsPerMonth: 10.5 })).toEqual(["0.requestsPerMonth"]);
    expect(issuesFor({ inputTokens: Number.NaN })).toEqual(["0.inputTokens"]);
    expect(issuesFor({ inputTokens: Number.POSITIVE_INFINITY })).toEqual(["0.inputTokens"]);
    expect(issuesFor({ requestsPerMonth: "50000" })).toEqual(["0.requestsPerMonth"]); // no silent coercion
  });

  it("rejects unknown task types, quality levels and extra fields", () => {
    expect(issuesFor({ taskType: "poetry" })).toEqual(["0.taskType"]);
    expect(issuesFor({ quality: "best" })).toEqual(["0.quality"]);
    expect(issuesFor({ costOverride: 0 })).toEqual(["0"]); // strict: no smuggled fields
  });

  it("rejects an empty workload, too many lines, or repeated ids", () => {
    expect(parseWorkload([]).ok).toBe(false);
    const many = Array.from({ length: LIMITS.linesPerWorkload + 1 }, (_, i) => ({ ...valid, id: `l${i}` }));
    expect(parseWorkload(many).ok).toBe(false);
    expect(parseWorkload([valid, valid]).ok).toBe(false);
  });

  it("rejects input that is not a list of lines at all", () => {
    for (const junk of [null, undefined, "lines", 42, { lines: [valid] }]) expect(parseWorkload(junk).ok).toBe(false);
  });
});
