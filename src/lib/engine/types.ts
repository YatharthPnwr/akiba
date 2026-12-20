export type TaskType =
  | "chat"
  | "extraction"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export const TASK_TYPES: readonly TaskType[] = [
  "chat",
  "extraction",
  "summarisation",
  "code",
  "rag",
  "agentic",
];

/** What the user told us about how good the answers must be. */
export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

/** How well a model does a given task type, per MODEL_TIERS.md. */
export type Tier = "frontier" | "strong" | "workable" | "unsuitable";

/** Tier for each (task type, model id). A missing entry means "unsuitable". */
export type TierTable = Record<TaskType, Partial<Record<string, Tier>>>;

/** One line of a workload, e.g. "support bot on Model A". */
export interface WorkloadLine {
  id: string;
  label?: string;
  /** Catalog id of the model in use today. */
  modelId: string;
  requestsPerMonth: number;
  /** Average input tokens per request. */
  inputTokens: number;
  /** Average output tokens per request. */
  outputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** Share (0-1) of each request's input that is a repeated prefix. */
  cachedPrefixShare: number;
  /** Share (0-1) of requests that can wait up to 24 hours. */
  deferrableShare: number;
  /** The line already uses prompt caching today. */
  alreadyCaching: boolean;
  /** The line already sends its deferrable share through a batch API. */
  alreadyBatching: boolean;
  /**
   * Share (0-1) of requests simple enough for a small model, used by routing.
   * Optional: when missing, the task type's default from DEFAULT_EASY_SHARE
   * applies. Later the intake will infer it from the user's description.
   */
  easyShare?: number;
}

/** The pricing levers, in the order the engine applies them. */
export type LeverKey = "downgrade" | "routing" | "caching" | "batch" | "commit";
