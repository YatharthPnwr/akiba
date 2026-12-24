import { z } from "zod";
import { LIMITS, parseWorkload } from "@/lib/engine/schema";
import { TASK_TYPES, type WorkloadLine } from "@/lib/engine/types";
import { CATALOG } from "@/lib/pricing/catalog";
import { newLine } from "@/lib/workload/lines";
import { statedNumbers } from "./stated";

/**
 * What the intake model must return, and how its answer becomes workload lines.
 *
 * The model fills a fixed JSON shape (strict structured output). Any number the
 * description doesn't give is null, and we fill it with a default. Either way
 * the field is reported as "guessed" so the UI can ask the user to check it.
 * Nothing the model returns reaches the engine without passing parseWorkload.
 */

/** Fields the model may leave to us or estimate. Shown to the user as "check these". */
export const GUESSABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "quality",
  "cachedPrefixShare",
  "deferrableShare",
  "easyShare",
] as const;
export type GuessableField = (typeof GUESSABLE_FIELDS)[number];

const MODEL_IDS = CATALOG.map((m) => m.id);
const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: "null" }] });

/**
 * JSON Schema sent with the request. Strict mode needs every property listed
 * as required and additionalProperties false; "not stated" is expressed as null.
 */
export const INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["lines", "unparsed"],
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "label",
          "modelId",
          "modelMatch",
          "modelMention",
          "requestsPerMonth",
          "inputTokens",
          "outputTokens",
          "taskType",
          "quality",
          "cachedPrefixShare",
          "deferrableShare",
          "easyShare",
          "alreadyCaching",
          "alreadyBatching",
          "estimated",
        ],
        properties: {
          label: { type: "string" },
          modelId: nullable({ type: "string", enum: MODEL_IDS }),
          modelMatch: { type: "string", enum: ["exact", "closest", "none"] },
          modelMention: nullable({ type: "string" }),
          requestsPerMonth: nullable({ type: "integer" }),
          inputTokens: nullable({ type: "integer" }),
          outputTokens: nullable({ type: "integer" }),
          taskType: { type: "string", enum: [...TASK_TYPES] },
          quality: nullable({ type: "string", enum: ["frontier", "good_enough", "cheapest"] }),
          cachedPrefixShare: nullable({ type: "number" }),
          deferrableShare: nullable({ type: "number" }),
          easyShare: nullable({ type: "number" }),
          alreadyCaching: { type: "boolean" },
          alreadyBatching: { type: "boolean" },
          estimated: { type: "array", items: { type: "string", enum: [...GUESSABLE_FIELDS] } },
        },
      },
    },
    unparsed: nullable({ type: "string" }),
  },
} as const;

/**
 * The same shape in Zod. Deliberately looser than the JSON Schema on values
 * (any string for the model id, any number for shares): wrong values are
 * repaired or defaulted in toDraft, while a wrong *shape* is a hard failure.
 */
const rawLineSchema = z.object({
  label: z.string(),
  modelId: z.string().nullable(),
  modelMatch: z.enum(["exact", "closest", "none"]),
  modelMention: z.string().nullable(),
  requestsPerMonth: z.number().nullable(),
  inputTokens: z.number().nullable(),
  outputTokens: z.number().nullable(),
  taskType: z.enum(TASK_TYPES as readonly [string, ...string[]]),
  quality: z.enum(["frontier", "good_enough", "cheapest"]).nullable(),
  cachedPrefixShare: z.number().nullable(),
  deferrableShare: z.number().nullable(),
  easyShare: z.number().nullable(),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
  estimated: z.array(z.string()),
});

export const rawIntakeSchema = z.object({
  lines: z.array(rawLineSchema),
  unparsed: z.string().nullable(),
});
export type RawIntake = z.infer<typeof rawIntakeSchema>;

export interface DraftLine {
  line: WorkloadLine;
  /** Fields we filled in or the model estimated. The user should check them. */
  guessed: GuessableField[];
  /** What the user should check on this line, e.g. an unmatched model name. */
  note?: string;
}

export interface IntakeDraft {
  lines: DraftLine[];
  /** Anything in the description that wasn't a workload, in the model's words. */
  unparsed?: string;
}

/**
 * Token sizes used when the description gives no clue, by task type. Stated
 * assumptions (see DEVLOG 2026-12-22), always marked as estimated in the UI.
 */
export const DEFAULT_TOKENS: Record<WorkloadLine["taskType"], { input: number; output: number }> = {
  chat: { input: 1_500, output: 300 },
  extraction: { input: 500, output: 30 },
  summarisation: { input: 3_000, output: 300 },
  code: { input: 2_000, output: 500 },
  rag: { input: 3_000, output: 400 },
  agentic: { input: 4_000, output: 800 },
};

/**
 * At or below this, the model probably counted how often a job runs ("every
 * night" = 30) instead of how many items it handles. We ask the user to check.
 */
const LIKELY_RUNS_PER_MONTH = 31;

/** For people whose model has no bill: a free tier, or their own hardware. */
const NO_BILL = "If yours is free or runs on your own machines, you pay nothing for it and there is nothing to save.";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** A whole number within bounds, or null if missing or not finite. */
function count(n: number | null, min: number, max: number): number | null {
  if (n === null || !Number.isFinite(n)) return null;
  return clamp(Math.round(n), min, max);
}

/** A share in 0–1. Models sometimes answer 60 for 60%, so 1 < n ≤ 100 is read as a percent. */
function share(n: number | null): number | null {
  if (n === null || !Number.isFinite(n) || n < 0) return null;
  return clamp(n > 1 && n <= 100 ? n / 100 : n, 0, 1);
}

/**
 * Turn the model's raw answer into draft lines that pass the workload schema.
 * Returns null when the answer has the wrong shape or nothing usable in it.
 * `description` is the visitor's own text, used only to see which token counts they typed.
 */
export function toDraft(raw: unknown, makeId: () => string, description = ""): IntakeDraft | null {
  const parsed = rawIntakeSchema.safeParse(raw);
  if (!parsed.success) return null;
  const stated = statedNumbers(description);

  const lines: DraftLine[] = parsed.data.lines.slice(0, LIMITS.linesPerWorkload).map((r) => {
    const base = newLine(makeId());
    const guessed = new Set<GuessableField>(
      r.estimated.filter((f): f is GuessableField => (GUESSABLE_FIELDS as readonly string[]).includes(f)),
    );
    const notes: string[] = [];

    const knownModel = r.modelId !== null && MODEL_IDS.includes(r.modelId);
    if (!knownModel || r.modelMatch !== "exact") guessed.add("modelId");
    if (!knownModel && r.modelMention) {
      notes.push(`We don't price "${r.modelMention.slice(0, 40)}" yet, so this line uses a stand-in model. Pick the closest one. ${NO_BILL}`);
    } else if (!knownModel) {
      notes.push(`We couldn't match a model we price, so this line uses a stand-in. Pick the one you use. ${NO_BILL}`);
    } else if (knownModel && r.modelMatch === "closest" && r.modelMention) {
      notes.push(`"${r.modelMention.slice(0, 40)}" matched to the closest model we price. Check it's right.`);
    }

    /** Use the model's value if it gave one, else our default, and remember which. */
    function pick<T>(field: GuessableField, value: T | null, fallback: T): T {
      if (value === null) {
        guessed.add(field);
        return fallback;
      }
      return value;
    }

    const requestsPerMonth = pick(
      "requestsPerMonth",
      count(r.requestsPerMonth, 0, LIMITS.requestsPerMonth),
      base.requestsPerMonth,
    );
    if (requestsPerMonth <= LIKELY_RUNS_PER_MONTH) {
      guessed.add("requestsPerMonth");
      notes.push(`${requestsPerMonth} requests a month looks low. If this job goes through many items, count each one.`);
    }

    const label = r.label.trim().slice(0, LIMITS.labelLength);
    const tokens = DEFAULT_TOKENS[r.taskType as WorkloadLine["taskType"]];
    const line: WorkloadLine = {
      id: base.id,
      ...(label ? { label } : {}),
      modelId: knownModel ? (r.modelId as string) : base.modelId,
      requestsPerMonth,
      inputTokens: pick("inputTokens", count(r.inputTokens, 1, LIMITS.inputTokens), tokens.input),
      outputTokens: pick("outputTokens", count(r.outputTokens, 1, LIMITS.outputTokens), tokens.output),
      taskType: r.taskType as WorkloadLine["taskType"],
      quality: pick("quality", r.quality, base.quality),
      cachedPrefixShare: pick("cachedPrefixShare", share(r.cachedPrefixShare), 0),
      deferrableShare: pick("deferrableShare", share(r.deferrableShare), 0),
      alreadyCaching: r.alreadyCaching,
      alreadyBatching: r.alreadyBatching,
    };
    // A missing easy share is not a guess: the engine's task default applies and the form shows it.
    const easy = share(r.easyShare);
    if (easy !== null) line.easyShare = easy;
    else guessed.delete("easyShare");
    // The model sometimes lists a number the visitor typed as its own estimate.
    for (const field of ["inputTokens", "outputTokens"] as const) {
      if (r[field] !== null && stated.has(line[field])) guessed.delete(field);
    }

    return { line, guessed: GUESSABLE_FIELDS.filter((f) => guessed.has(f)), ...(notes.length > 0 ? { note: notes.join(" ") } : {}) };
  });

  // Last gate: the same schema the form and the reports API use.
  if (lines.length > 0 && !parseWorkload(lines.map((d) => d.line)).ok) return null;

  const unparsed = parsed.data.unparsed?.trim().slice(0, 300);
  if (lines.length === 0 && !unparsed) return null;
  return { lines, ...(unparsed ? { unparsed } : {}) };
}
