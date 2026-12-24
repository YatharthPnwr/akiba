import { formatUsdWhole } from "@/lib/format";
import type { NewLead } from "@/lib/leads/create";
import { EFFICIENT_BELOW_USD } from "@/lib/engine";

/** https://resend.com/docs/api-reference/emails/send-email */
export const RESEND_URL = "https://api.resend.com/emails";
/** The visitor is waiting for the page, so a slow provider must not hold it up. */
const TIMEOUT_MS = 4_000;

export interface EmailConfig {
  apiKey?: string;
  /** A sender on a domain verified with Resend, e.g. "Akiba <reports@example.com>". */
  from?: string;
}

type Report = Pick<NewLead, "email" | "currentMonthlyUsd" | "monthlySavingsUsd">;

/** Only our own words, the link and rounded numbers: nothing a visitor typed goes into the mail. */
export function reportEmail(report: Report, url: string): { subject: string; text: string; html: string } {
  const efficient = report.monthlySavingsUsd < EFFICIENT_BELOW_USD;
  const subject = efficient
    ? "Your LLM cost report: already efficient"
    : `Your LLM cost report: ${formatUsdWhole(report.monthlySavingsUsd * 12)} a year to save`;
  const bill = efficient
    ? `You pay about ${formatUsdWhole(report.currentMonthlyUsd)} a month, and nothing is worth changing today.`
    : `You pay about ${formatUsdWhole(report.currentMonthlyUsd)} a month. It could be ${formatUsdWhole(report.currentMonthlyUsd - report.monthlySavingsUsd)}.`;
  const privacy = "Anyone with the link can open the report. It never shows your email or company.";
  const why = "You're getting this one email because you saved a report on Akiba.";
  return {
    subject,
    text: [bill, `Your report: ${url}`, privacy, why].join("\n\n"),
    html: `<p>${bill}</p><p><a href="${url}">Open your report</a></p><p>${privacy}</p><p>${why}</p>`,
  };
}

/**
 * Email the report link with Resend. Returns whether it was sent, and never
 * throws: the lead is already stored and the page shows the link either way.
 * Off unless both settings are present, because Resend only delivers to
 * strangers from a verified domain.
 */
export async function sendReportEmail(
  report: Report,
  url: string,
  { apiKey, from }: EmailConfig,
  doFetch: typeof fetch = fetch,
): Promise<boolean> {
  if (!apiKey || !from) return false;
  try {
    const response = await doFetch(RESEND_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ from, to: [report.email], ...reportEmail(report, url) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Status only: the body can repeat the visitor's address.
    if (!response.ok) console.error("email: provider returned", response.status);
    return response.ok;
  } catch (error) {
    console.error("email: request failed", error instanceof Error ? error.name : "unknown");
    return false;
  }
}
