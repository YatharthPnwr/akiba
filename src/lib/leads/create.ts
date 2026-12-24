import { z } from "zod";
import { createReport, newSlug, type InsertReport } from "@/lib/reports/create";
import { SPEND_BAND_VALUES, type SpendBand } from "./spendBands";

export const leadSchema = z.strictObject({
  email: z.email({ error: "Enter a valid email address." }).max(254),
  company: z.string().trim().max(100).optional(),
  role: z.string().trim().max(80).optional(),
  /** What they say they spend in total, which may be more than the lines they entered. */
  spendBand: z.enum(SPEND_BAND_VALUES).optional(),
  wantsCall: z.boolean(),
  wantsPriceAlerts: z.boolean(),
  /** Honeypot: hidden from people, so anything in it came from a bot. */
  website: z.string().max(200).optional(),
});

export interface NewLead {
  reportSlug: string;
  email: string;
  company: string | null;
  role: string | null;
  spendBand: SpendBand | null;
  wantsCall: boolean;
  wantsPriceAlerts: boolean;
  currentMonthlyUsd: number;
  monthlySavingsUsd: number;
}

export type InsertLead = (lead: NewLead) => Promise<void>;

export type LeadResult =
  | { ok: true; slug: string }
  | { ok: false; issues: { path: string; message: string }[] };

/**
 * Save the workload as a report, then the lead pointing at it. Spend and
 * savings come from the server's own engine run, never from the browser.
 * A bot that fills the honeypot gets a normal-looking answer and nothing is stored.
 */
export async function createLead(
  body: unknown,
  insertReport: InsertReport,
  insertLead: InsertLead,
  makeSlug: () => string = newSlug,
): Promise<LeadResult> {
  const obj = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const { lines, ...contact } = obj;
  const parsed = leadSchema.safeParse(contact);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) };
  }
  const lead = parsed.data;
  if (lead.website) return { ok: true, slug: makeSlug() };
  if (!lead.wantsCall && !lead.wantsPriceAlerts) {
    return { ok: false, issues: [{ path: "wantsCall", message: "Choose at least one: a call or price alerts." }] };
  }

  const report = await createReport({ lines }, insertReport, makeSlug);
  if (!report.ok) return report;

  await insertLead({
    reportSlug: report.slug,
    email: lead.email.toLowerCase(),
    company: lead.company || null,
    role: lead.role || null,
    spendBand: lead.spendBand ?? null,
    wantsCall: lead.wantsCall,
    wantsPriceAlerts: lead.wantsPriceAlerts,
    currentMonthlyUsd: Math.round(report.result.totals.currentMonthly),
    monthlySavingsUsd: Math.round(report.result.totals.monthlySavings),
  });
  return { ok: true, slug: report.slug };
}
