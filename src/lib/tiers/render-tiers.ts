// Imports use the .ts extension so `node --experimental-strip-types` can run
// scripts/tiers-docs.ts directly, with no build step.
import { CATALOG, getModel } from "../pricing/catalog.ts";
import {
  EVIDENCE,
  FRONTIER_MIN,
  JUDGMENT_TIERS,
  PLACEMENTS,
  SOURCES,
  TASK_ORDER,
  TASK_THRESHOLDS,
  TIERS_CHECKED,
  tierForPlacement,
  type Placement,
} from "./tiers.ts";

const TASK_LABELS = {
  chat: "Chat",
  extraction: "Extraction",
  summarisation: "Summarisation",
  code: "Code",
  rag: "RAG / Q&A",
  agentic: "Agentic",
} as const;

function scoreCell(p: Placement): string {
  if (p.basis === "measured") return `${p.score}`;
  if (p.basis === "estimated") return `${p.score} (estimated)`;
  return "— (judgment)";
}

function evidenceLine(p: Placement): string {
  const e = EVIDENCE.find((x) => x.modelId === p.modelId)!;
  const name = getModel(e.modelId).name;
  const parts: string[] = [`- **${name}**, listed as "${e.sourceName}":`];
  if (e.index !== undefined) parts.push(`Intelligence Index ${e.index} — ${SOURCES.index}.`);
  if (e.gdpvalElo !== undefined) parts.push(`GDPval-AA Elo ${e.gdpvalElo} — ${e.gdpvalUrl ?? SOURCES.gdpval}.`);
  if (p.basis === "estimated") {
    const from = EVIDENCE.find((x) => x.modelId === p.estimatedFrom)!;
    parts.push(
      `No index score, so it takes the index of ${getModel(from.modelId).name} (${from.index}), the scored model with the nearest Elo (${from.gdpvalElo}).`,
    );
  }
  if (p.basis === "judgment") {
    const tasks = TASK_ORDER.filter((t) => JUDGMENT_TIERS[t]).map((t) => TASK_LABELS[t].toLowerCase());
    parts.push(`Placed by judgment: "workable" for ${tasks.join(" and ")}, "unsuitable" for the rest.`);
  }
  if (e.note) parts.push(e.note);
  parts.push(`Checked ${e.checkedOn ?? TIERS_CHECKED}.`);
  return parts.join(" ");
}

/** The full MODEL_TIERS.md, generated from src/lib/tiers/tiers.ts. */
export function renderModelTiers(): string {
  const header = `| Model | Score | ${TASK_ORDER.map((t) => TASK_LABELS[t]).join(" | ")} |`;
  const rule = `|${" --- |".repeat(TASK_ORDER.length + 2)}`;
  const rows = PLACEMENTS.map(
    (p) => `| ${getModel(p.modelId).name} | ${scoreCell(p)} | ${TASK_ORDER.map((t) => tierForPlacement(p, t)).join(" | ")} |`,
  );
  const untiered = CATALOG.filter((m) => !PLACEMENTS.some((p) => p.modelId === m.id)).map((m) => m.name);

  return [
    "# Model tiers",
    "",
    "How well each model does each task type. The cost engine only recommends a model whose tier meets the user's quality bar:",
    "",
    '- **Frontier** quality accepts only "frontier" models.',
    '- **Good enough** accepts "frontier" or "strong".',
    '- **Cheapest that works** accepts "frontier", "strong" or "workable".',
    "",
    'Routing is different: it sends only the easy share of requests to a small model, so that model needs to be "workable" or better for the task, not to meet the bar.',
    "",
    "This file is generated from `src/lib/tiers/tiers.ts` by `pnpm tiers:docs`, and a test fails if the two ever disagree.",
    "",
    "## Method",
    "",
    `1. **One capability score per model:** the Artificial Analysis Intelligence Index v5.1 (${SOURCES.index}). It is a broad index whose evaluations include coding and agentic work. Per-model coding and agentic scores were only shown as charts, so one general score is used for every task.`,
    `2. **No index score, but a GDPval-AA Elo** (${SOURCES.gdpval}, real-world knowledge-work tasks): the model takes the index of the scored model with the nearest Elo, if one is within 100 points. Marked "estimated".`,
    '3. **Neither:** placed by judgment and marked so. Small models are commonly good enough for simple extraction and summaries, so they are "workable" there and "unsuitable" elsewhere.',
    "4. **Score to tier:** the thresholds below are judgment calls. Harder tasks need a higher score for the same tier.",
    "",
    "| Task | Frontier | Strong | Workable |",
    "| --- | --- | --- | --- |",
    ...TASK_ORDER.map(
      (t) => `| ${TASK_LABELS[t]} | ${FRONTIER_MIN}+ | ${TASK_THRESHOLDS[t].strong}+ | ${TASK_THRESHOLDS[t].workable}+ |`,
    ),
    "",
    "## Tiers",
    "",
    header,
    rule,
    ...rows,
    "",
    `Not tiered (legacy or preview models, accepted as input but never recommended): ${untiered.join(", ")}.`,
    "",
    "## Evidence per model",
    "",
    ...PLACEMENTS.map(evidenceLine),
    "",
    "## Limits",
    "",
    "- Scores are for each model's highest reasoning setting listed (for example \"Max\"). Run at a lower setting, a model may do worse than its tier says.",
    "- A general index is not a task benchmark. A model can rank lower overall and still be very good at, say, extraction.",
    "- The thresholds and the judgment placements are ours, not the source's. The user can always pick a different model.",
    "",
  ].join("\n");
}
