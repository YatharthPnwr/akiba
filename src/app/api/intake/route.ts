import { countHit } from "@/lib/db/queries";
import { allowGlobal, allowRequest, intakeDailyRule, RULES } from "@/lib/guards/rateLimit";
import { extractWorkload, type IntakeFailure } from "@/lib/intake/extract";
import { MAX_DESCRIPTION_CHARS } from "@/lib/intake/prompt";

const STATUS: Record<IntakeFailure, number> = {
  disabled: 503,
  empty: 400,
  too_long: 413,
  rate_limited: 429,
  daily_cap: 503,
  busy: 503,
  timeout: 504,
  invalid_output: 502,
  no_workload: 422,
  upstream: 502,
};

const fail = (error: IntakeFailure) => Response.json({ error }, { status: STATUS[error] });

/**
 * Plain-English intake: { text } in, draft workload lines out.
 * Every failure returns a typed error and the page falls back to the form.
 * Checks run cheapest first, and the global cap is counted last so that
 * rejected requests don't use up the day's shared quota.
 */
export async function POST(request: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (process.env.INTAKE_ENABLED === "false" || !apiKey) return fail("disabled");

    let text: unknown;
    try {
      text = ((await request.json()) as { text?: unknown }).text;
    } catch {
      return fail("empty");
    }
    if (typeof text !== "string" || text.trim().length < 10) return fail("empty");
    if (text.length > MAX_DESCRIPTION_CHARS) return fail("too_long");

    if (!(await allowRequest(request.headers, RULES.intake, countHit))) return fail("rate_limited");
    if (!(await allowGlobal(intakeDailyRule(), countHit))) return fail("daily_cap");

    const out = await extractWorkload(text.trim(), { apiKey, model: process.env.INTAKE_MODEL || undefined });
    if (!out.ok) return fail(out.error);
    return Response.json(out.draft);
  } catch (error) {
    console.error("POST /api/intake failed", error);
    return fail("upstream");
  }
}
