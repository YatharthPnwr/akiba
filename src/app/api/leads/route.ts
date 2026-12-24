import { countHit, insertLead, insertReport } from "@/lib/db/queries";
import { allowRequest, RULES } from "@/lib/guards/rateLimit";
import { createLead } from "@/lib/leads/create";

const MAX_BODY_BYTES = 64 * 1024;

/**
 * Lead capture: { email, company?, role?, spendBand?, wantsCall, wantsPriceAlerts, lines }.
 * Saves the report and the lead; returns { slug } so the page can show the
 * report link. No email is sent (see README, "Known gaps").
 */
export async function POST(request: Request) {
  try {
    if (!(await allowRequest(request.headers, RULES.leads, countHit))) {
      return Response.json(
        { error: "rate_limited", message: "Too many requests from you this hour. Try again later." },
        { status: 429 },
      );
    }
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return Response.json({ error: "too_large", message: "That request is too large." }, { status: 413 });
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ error: "invalid_json", message: "The request wasn't valid JSON." }, { status: 400 });
    }

    const out = await createLead(body, insertReport, insertLead);
    if (!out.ok) {
      return Response.json(
        { error: "invalid", message: out.issues[0]?.message ?? "Some details aren't valid.", issues: out.issues },
        { status: 400 },
      );
    }
    return Response.json({ slug: out.slug }, { status: 201 });
  } catch (error) {
    console.error("POST /api/leads failed", error);
    return Response.json(
      { error: "server_error", message: "We couldn't save your details. Please try again." },
      { status: 500 },
    );
  }
}
