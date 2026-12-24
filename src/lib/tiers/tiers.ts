// Imports use the .ts extension so `node --experimental-strip-types` can run
// scripts/tiers-docs.ts directly, with no build step.
import type { TaskType, Tier, TierTable } from "../engine/types.ts";

/**
 * How well each current model does each task type, and where that comes from.
 *
 * Method (see MODEL_TIERS.md, generated from this file):
 * 1. Every model gets one capability score: its Artificial Analysis
 *    Intelligence Index v5.1, a broad index that includes coding and agentic
 *    evaluations. Per-model coding and agentic scores are not published in a
 *    form we could read, so one general score is used for every task.
 * 2. A model with no index score but a GDPval-AA Elo borrows the index of the
 *    scored model with the nearest Elo ("estimated").
 * 3. A model with neither is placed by judgment ("judgment").
 * 4. The score becomes a tier per task type with fixed thresholds: harder
 *    tasks need a higher score for the same tier.
 */

export const TIERS_CHECKED = "2026-12-21";

export const SOURCES = {
  index: "https://artificialanalysis.ai/leaderboards/models",
  gdpval: "https://artificialanalysis.ai/evaluations/gdpval-aa",
} as const;

/** A score of at least this is "frontier" for every task type. */
export const FRONTIER_MIN = 54;

/** Minimum score for "strong" and "workable", per task type. Harder tasks ask more. */
export const TASK_THRESHOLDS: Record<TaskType, { strong: number; workable: number }> = {
  agentic: { strong: 50, workable: 34 },
  code: { strong: 45, workable: 30 },
  chat: { strong: 35, workable: 20 },
  rag: { strong: 35, workable: 20 },
  summarisation: { strong: 30, workable: 15 },
  extraction: { strong: 30, workable: 15 },
};

/** Tiers for models with no usable score: small models are commonly fine for simple extraction and summaries. */
export const JUDGMENT_TIERS: Partial<Record<TaskType, Tier>> = {
  extraction: "workable",
  summarisation: "workable",
};

export interface ModelEvidence {
  modelId: string;
  /** Model name and variant exactly as the source shows it. */
  sourceName: string;
  /** Intelligence Index v5.1, if published. */
  index?: number;
  /** GDPval-AA v2.1 Elo, if published. */
  gdpvalElo?: number;
  /** Page the GDPval Elo was read from, if not the GDPval leaderboard. */
  gdpvalUrl?: string;
  note?: string;
  /** When this row was read, if later than TIERS_CHECKED. */
  checkedOn?: string;
}

const INDEX_511 =
  "Released 21 December 2026, so it was read later than the other rows; its page labels the index v5.1.1. The scores for Fable 5.2, GPT-6.3 Astra, GPT-6.2 Sol, Gemini 4 Carbon, Haiku 5.5 and GPT-6 Luna were re-read the same day and had not moved.";

/** Scores as published, checked on TIERS_CHECKED. Legacy and preview models are not tiered. */
export const EVIDENCE: readonly ModelEvidence[] = [
  { modelId: "anthropic/claude-opus-5-6", sourceName: "Claude Opus 5.6 (Max, Default Fallback)", index: 65, gdpvalElo: 1769, checkedOn: "2026-12-24", note: INDEX_511 },
  { modelId: "anthropic/claude-fable-5-2", sourceName: "Claude Fable 5.2 (Max, Default Fallback)", index: 62, gdpvalElo: 1833 },
  { modelId: "openai/gpt-6.3-astra", sourceName: "GPT-6.3 Astra (Max)", index: 61 },
  { modelId: "anthropic/claude-sonnet-5-6", sourceName: "Claude Sonnet 5.6 (Max, Default Fallback)", index: 59, gdpvalElo: 1804, checkedOn: "2026-12-24", note: INDEX_511 },
  { modelId: "google/gemini-4-carbon", sourceName: "Gemini 4 Carbon (High)", index: 55, gdpvalElo: 1733 },
  { modelId: "google/gemini-helium", sourceName: "Gemini Helium (Xhigh)", index: 55 },
  { modelId: "openai/gpt-6.2-sol", sourceName: "GPT-6.2 Sol (Max)", index: 54, gdpvalElo: 1549 },
  {
    modelId: "deepseek/deepseek-flash",
    sourceName: "DeepSeek V4.1 Flash 1214 (Max)",
    index: 38,
    gdpvalElo: 1600,
    note: "The GDPval Elo is for the \"DeepSeek V4.1 Flash (Max)\" row.",
  },
  { modelId: "anthropic/claude-haiku-5-5", sourceName: "Claude Haiku 5.5 (Max)", index: 34, gdpvalElo: 1629 },
  { modelId: "openai/gpt-6-luna", sourceName: "GPT-6 Luna (Max)", index: 24, gdpvalElo: 1446 },
  {
    modelId: "mistral/mistral-large-4",
    sourceName: "Mistral Large 4 (High)",
    index: 24,
    gdpvalElo: 1434,
    note: "The GDPval Elo is for the \"Mistral Large 4 Preview\" row.",
  },
  {
    modelId: "google/gemini-3.8-flash",
    sourceName: "Gemini 3.8 Flash (High)",
    gdpvalElo: 1447,
    gdpvalUrl: "https://artificialanalysis.ai/models/gemini-3-8-flash",
    note: "Artificial Analysis marks this model as deprecated in favour of Gemini 4 Hydrogen; Google's pricing page still listed it on 2026-12-19.",
  },
  {
    modelId: "deepseek/deepseek-v4-pro",
    sourceName: "DeepSeek V4 Pro 0813 (Max)",
    gdpvalElo: 1459,
    gdpvalUrl: "https://artificialanalysis.ai/models/deepseek-v4-pro",
    note: "Artificial Analysis lists the 0813 version; it may differ from the version DeepSeek serves today.",
  },
  {
    modelId: "groq/gpt-oss-120b",
    sourceName: "gpt-oss-120b (High)",
    gdpvalElo: 618,
    gdpvalUrl: "https://artificialanalysis.ai/models/gpt-oss-120b",
    note: "No index score, and an Elo far below every scored model, so no score is estimated.",
  },
  {
    modelId: "groq/gpt-oss-20b",
    sourceName: "gpt-oss-20b (High)",
    gdpvalElo: 350,
    gdpvalUrl: "https://artificialanalysis.ai/models/gpt-oss-20b",
    note: "No index score, and an Elo far below every scored model, so no score is estimated.",
  },
  {
    modelId: "mistral/mistral-small-4",
    sourceName: "Mistral Small 4 (Reasoning)",
    gdpvalElo: 372,
    gdpvalUrl: "https://artificialanalysis.ai/models/mistral-small-4",
    note: "No index score, and an Elo far below every scored model, so no score is estimated.",
  },
  {
    modelId: "google/gemini-3.5-flash-lite",
    sourceName: "Gemini 3.5 Flash-Lite",
    note: "Listed with no index score, and no GDPval Elo we could verify.",
  },
  {
    modelId: "mistral/ministral-3-3b",
    sourceName: "Ministral 3 3B",
    note: "Listed with no index score, and no GDPval Elo we could verify.",
  },
];

/** An Elo this far below the lowest-scored model is not used to estimate a score. */
const MAX_ELO_GAP = 100;

export type Basis = "measured" | "estimated" | "judgment";

export interface Placement {
  modelId: string;
  basis: Basis;
  /** The capability score used for tiers; null when placed by judgment. */
  score: number | null;
  /** For "estimated": the scored model whose Elo was nearest. */
  estimatedFrom?: string;
}

/** Turn one model's evidence into a score, measured or estimated, or none. */
export function placeModel(e: ModelEvidence, evidence: readonly ModelEvidence[] = EVIDENCE): Placement {
  if (e.index !== undefined) return { modelId: e.modelId, basis: "measured", score: e.index };
  if (e.gdpvalElo !== undefined) {
    const scored = evidence.filter((x) => x.index !== undefined && x.gdpvalElo !== undefined);
    const nearest = scored.reduce((a, b) =>
      Math.abs(a.gdpvalElo! - e.gdpvalElo!) <= Math.abs(b.gdpvalElo! - e.gdpvalElo!) ? a : b,
    );
    if (Math.abs(nearest.gdpvalElo! - e.gdpvalElo!) <= MAX_ELO_GAP) {
      return { modelId: e.modelId, basis: "estimated", score: nearest.index!, estimatedFrom: nearest.modelId };
    }
  }
  return { modelId: e.modelId, basis: "judgment", score: null };
}

export function tierFromScore(score: number, task: TaskType): Tier {
  if (score >= FRONTIER_MIN) return "frontier";
  const t = TASK_THRESHOLDS[task];
  if (score >= t.strong) return "strong";
  if (score >= t.workable) return "workable";
  return "unsuitable";
}

export const TASK_ORDER: readonly TaskType[] = ["chat", "extraction", "summarisation", "code", "rag", "agentic"];

export function tierForPlacement(p: Placement, task: TaskType): Tier {
  return p.score === null ? (JUDGMENT_TIERS[task] ?? "unsuitable") : tierFromScore(p.score, task);
}

export const PLACEMENTS: readonly Placement[] = EVIDENCE.map((e) => placeModel(e));

/** The tier table the engine uses. A model missing here is "unsuitable" for that task. */
export const TIERS: TierTable = Object.fromEntries(
  TASK_ORDER.map((task) => [task, Object.fromEntries(PLACEMENTS.map((p) => [p.modelId, tierForPlacement(p, task)]))]),
) as TierTable;
