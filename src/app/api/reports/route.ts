import { countHit, insertReport } from "@/lib/db/queries";
import { allowRequest, RULES } from "@/lib/guards/rateLimit";
import { createReport } from "@/lib/reports/create";

/** 20 lines of workload JSON is a few KB; anything far bigger is not a real report. */
const MAX_BODY_BYTES = 64 * 1024;

/** Save a workload as a shareable report. Returns { slug }. */
export async function POST(request: Request) {
  try {
    if (!(await allowRequest(request.headers, RULES.reports, countHit))) {
      return Response.json(
        { error: "rate_limited", message: "Too many reports from you this hour. Try again later." },
        { status: 429 },
      );
    }

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return Response.json({ error: "too_large", message: "That workload is too large to save." }, { status: 413 });
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ error: "invalid_json", message: "The request wasn't valid JSON." }, { status: 400 });
    }

    const out = await createReport(body, insertReport);
    if (!out.ok) {
      return Response.json(
        { error: "invalid_workload", message: "Some workload values aren't valid.", issues: out.issues },
        { status: 400 },
      );
    }
    return Response.json({ slug: out.slug }, { status: 201 });
  } catch (error) {
    console.error("POST /api/reports failed", error);
    return Response.json(
      { error: "server_error", message: "We couldn't save your report. Please try again." },
      { status: 500 },
    );
  }
}
