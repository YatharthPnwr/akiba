import { z } from "zod";
import { CATALOG } from "@/lib/pricing/catalog";
import { TASK_TYPES, type TaskType, type WorkloadLine } from "./types";

/**
 * The one definition of a valid workload line. The form, the plain-English
 * intake and the reports API all parse with it, so the engine never sees a
 * line that one entry point accepts and another would reject.
 */

/** Bounds on every number. Generous, but they stop absurd input (and absurd costs) early. */
export const LIMITS = {
  requestsPerMonth: 1_000_000_000,
  /** Largest context window in the catalog is 2M tokens. */
  inputTokens: 2_000_000,
  outputTokens: 200_000,
  linesPerWorkload: 20,
  idLength: 64,
  labelLength: 80,
} as const;

const MODEL_IDS = CATALOG.map((m) => m.id) as [string, ...string[]];
const share = z.number().min(0).max(1);

export const workloadLineSchema = z.strictObject({
  id: z.string().min(1).max(LIMITS.idLength),
  label: z.string().trim().max(LIMITS.labelLength).optional(),
  modelId: z.enum(MODEL_IDS, { error: "Unknown model: pick one from the list." }),
  requestsPerMonth: z.number().int().min(0).max(LIMITS.requestsPerMonth),
  inputTokens: z.number().int().min(1).max(LIMITS.inputTokens),
  outputTokens: z.number().int().min(1).max(LIMITS.outputTokens),
  taskType: z.enum(TASK_TYPES as readonly [TaskType, ...TaskType[]]),
  quality: z.enum(["frontier", "good_enough", "cheapest"]),
  cachedPrefixShare: share,
  deferrableShare: share,
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
  easyShare: share.optional(),
});

export const workloadSchema = z
  .array(workloadLineSchema)
  .min(1, { error: "Add at least one workload line." })
  .max(LIMITS.linesPerWorkload, { error: `At most ${LIMITS.linesPerWorkload} lines per workload.` })
  .refine((lines) => new Set(lines.map((l) => l.id)).size === lines.length, {
    error: "Each line needs its own id.",
  });

// Compile-time check that the schema and the engine's type describe exactly the same thing.
type Parsed = z.infer<typeof workloadLineSchema>;
// (The generic-function form compares types exactly, optional fields included.)
type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const _schemaMatchesType: Same<Parsed, WorkloadLine> = true;
void _schemaMatchesType;

export type ParseResult =
  | { ok: true; lines: WorkloadLine[] }
  | { ok: false; issues: { path: string; message: string }[] };

/** Parse untrusted input (a request body, localStorage, LLM output) into workload lines. */
export function parseWorkload(input: unknown): ParseResult {
  const result = workloadSchema.safeParse(input);
  if (result.success) return { ok: true, lines: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  };
}
