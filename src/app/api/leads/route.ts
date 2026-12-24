import { countHit, insertLead, insertReport } from "@/lib/db/queries";
import { sendReportEmail } from "@/lib/email/report";
import { allowRequest, RULES } from "@/lib/guards/rateLimit";
import { createLead } from "@/lib/leads/create";
import { siteUrl } from "@/lib/site";

const MAX_BODY_BYTES = 64 * 1024;

/**
 * Lead capture: { email, company?, role?, spendBand?, wantsCall, wantsPriceAlerts, lines }.
 * Saves the report and the lead, then emails the report link if a sender is
 * set up. Returns { slug, emailed }, so the page can show the link and say
 * whether it was sent as well.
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

    let emailed = false;
    // Only stored leads get a mail, so a bot caught by the honeypot can't use us to send any.
    const out = await createLead(body, insertReport, async (lead) => {
      await insertLead(lead);
      emailed = await sendReportEmail(lead, new URL(`/r/${lead.reportSlug}`, siteUrl()).href, {
        apiKey: process.env.RESEND_API_KEY,
        from: process.env.EMAIL_FROM,
      });
    });
    if (!out.ok) {
      return Response.json(
        { error: "invalid", message: out.issues[0]?.message ?? "Some details aren't valid.", issues: out.issues },
        { status: 400 },
      );
    }
    return Response.json({ slug: out.slug, emailed }, { status: 201 });
  } catch (error) {
    console.error("POST /api/leads failed", error);
    return Response.json(
      { error: "server_error", message: "We couldn't save your details. Please try again." },
      { status: 500 },
    );
  }
}
