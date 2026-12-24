import type { QualityRequirement, TaskType, WorkloadLine } from "@/lib/engine/types";

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat or support",
  extraction: "Extraction or classification",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "Q&A over your documents (RAG)",
  agentic: "Agents and tool use",
};

export const QUALITY_OPTIONS: readonly {
  value: QualityRequirement;
  label: string;
  hint: string;
}[] = [
  { value: "frontier", label: "Best available", hint: "Only top-tier models for this task." },
  { value: "good_enough", label: "Good enough", hint: "Top-tier or strong models." },
  { value: "cheapest", label: "Cheapest that works", hint: "Any model rated workable or better." },
];

/** A new blank-ish line: sensible numbers the user then edits. */
export function newLine(id: string): WorkloadLine {
  return {
    id,
    modelId: "openai/gpt-6.2-sol",
    requestsPerMonth: 10_000,
    inputTokens: 1_000,
    outputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0,
    deferrableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
  };
}

/** Shown on a first visit so the page is never empty. Marked as an example in the UI. */
export const STARTER_WORKLOAD: readonly WorkloadLine[] = [
  {
    id: "example-1",
    label: "Support chatbot",
    modelId: "anthropic/claude-sonnet-5-6",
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
];

/**
 * The bill drawn under "How it works". Picked because all five steps save
 * something on it; a test checks that this stays true when prices change.
 */
export const WALKTHROUGH_LINE: WorkloadLine = {
  id: "walkthrough",
  label: "Document questions",
  modelId: "google/gemini-4-carbon",
  requestsPerMonth: 200_000,
  inputTokens: 2_000,
  outputTokens: 400,
  taskType: "rag",
  quality: "frontier",
  cachedPrefixShare: 0.6,
  deferrableShare: 0.5,
  alreadyCaching: false,
  alreadyBatching: false,
};
