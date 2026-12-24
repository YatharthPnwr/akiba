import { INTAKE_JSON_SCHEMA, toDraft, type IntakeDraft } from "./schema";
import { SYSTEM_PROMPT, userMessage } from "./prompt";

/**
 * One call to the intake model. Groq's free plan, through its
 * OpenAI-compatible chat completions endpoint, so no SDK is needed:
 * https://console.groq.com/docs/openai
 */
export const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
export const DEFAULT_INTAKE_MODEL = "openai/gpt-oss-120b";
/** Takes over when the main model's per-minute quota is full. Groq counts each model separately. */
export const BACKUP_INTAKE_MODEL = "openai/gpt-oss-20b";

/** Every way intake can fail. Each maps to its own message, then the manual form. */
export type IntakeFailure =
  | "disabled"
  | "empty"
  | "too_long"
  | "rate_limited"
  | "daily_cap"
  | "busy"
  | "timeout"
  | "invalid_output"
  | "no_workload"
  | "upstream";

export type IntakeResult = { ok: true; draft: IntakeDraft } | { ok: false; error: IntakeFailure };

export interface ExtractOptions {
  apiKey: string;
  model?: string;
  /** For both attempts together. */
  timeoutMs?: number;
  /** Injected so tests never call the network. */
  fetch?: typeof fetch;
  makeId?: () => string;
}

/** Room for a 20-line answer; the reasoning tokens of a low-effort run fit as well. */
const MAX_COMPLETION_TOKENS = 4_000;

export async function extractWorkload(description: string, options: ExtractOptions): Promise<IntakeResult> {
  const {
    apiKey,
    model = DEFAULT_INTAKE_MODEL,
    timeoutMs = 20_000,
    fetch: doFetch = fetch,
    makeId = () => crypto.randomUUID(),
  } = options;

  const signal = AbortSignal.timeout(timeoutMs);
  const ask = (modelId: string) =>
    doFetch(GROQ_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: modelId,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMessage(description) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "workload", strict: true, schema: INTAKE_JSON_SCHEMA },
        },
        reasoning_effort: "low",
        include_reasoning: false,
        max_completion_tokens: MAX_COMPLETION_TOKENS,
        temperature: 0,
      }),
      signal,
    });

  let response: Response;
  try {
    response = await ask(model);
    if (response.status === 429 && model !== BACKUP_INTAKE_MODEL) response = await ask(BACKUP_INTAKE_MODEL);
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "TimeoutError" || name === "AbortError") return { ok: false, error: "timeout" };
    console.error("intake: request failed", error);
    return { ok: false, error: "upstream" };
  }

  if (response.status === 429) return { ok: false, error: "busy" };
  if (response.status === 400) {
    // Groq checks strict output after generating it and rejects the whole answer
    // over one stray value. Our own schema is more forgiving (it drops unknown
    // "estimated" entries, clamps numbers), so give the rejected answer that chance.
    const salvaged = await salvage(response, makeId, description);
    if (salvaged) return salvaged;
    return { ok: false, error: "invalid_output" };
  }
  if (!response.ok) {
    // Status only: the body can quote the visitor's description, and we promise not to keep it.
    console.error("intake: provider returned", response.status);
    return { ok: false, error: "upstream" };
  }

  let content: unknown;
  let finish: unknown;
  try {
    const body = (await response.json()) as { choices?: { finish_reason?: string; message?: { content?: unknown } }[] };
    content = body.choices?.[0]?.message?.content;
    finish = body.choices?.[0]?.finish_reason;
  } catch {
    return { ok: false, error: "invalid_output" };
  }
  // A cut-off answer is not trustworthy even if it happens to parse.
  if (finish !== "stop" || typeof content !== "string") return { ok: false, error: "invalid_output" };

  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    return { ok: false, error: "invalid_output" };
  }

  const draft = toDraft(raw, makeId, description);
  if (!draft) return { ok: false, error: "invalid_output" };
  if (draft.lines.length === 0) return { ok: false, error: "no_workload" };
  return { ok: true, draft };
}

/** Run a json_validate_failed answer through our own validation; null if it isn't one or doesn't pass. */
async function salvage(response: Response, makeId: () => string, description: string): Promise<IntakeResult | null> {
  const text = await response.text().catch(() => "");
  let generation: unknown;
  try {
    const body = JSON.parse(text) as { error?: { code?: string; failed_generation?: unknown } };
    if (body.error?.code !== "json_validate_failed") {
      console.error("intake: provider returned 400", body.error?.code);
      return null;
    }
    generation = JSON.parse(String(body.error.failed_generation));
  } catch {
    return null;
  }
  const draft = toDraft(generation, makeId, description);
  if (!draft) return null;
  if (draft.lines.length === 0) return { ok: false, error: "no_workload" };
  return { ok: true, draft };
}
