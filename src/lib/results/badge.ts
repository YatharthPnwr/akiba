/**
 * What the savings badge (the card on the lanyard, its flat fallback and,
 * later, the share image) shows. Pure, so all three stay in step.
 */
import { LEVER_ORDER, type EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { LEVER_LABELS, savingsShare } from "./present";

export interface BadgeData {
  efficient: boolean;
  /** "$3,332", or the monthly spend when efficient. */
  headline: string;
  headlineCaption: string;
  today: string;
  optimised: string;
  /** "93%" or "—" when today's bill is zero. */
  cut: string;
  /** Name of the lever that saves the most, or null if none saves anything. */
  topLever: string | null;
  /** "Support chatbot +2 more". */
  workload: string;
  issued: string;
}

const issuedFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function badgeData(result: EngineResult, lines: readonly WorkloadLine[], issuedOn: Date): BadgeData {
  const { totals, flag } = result;
  const share = savingsShare(totals.currentMonthly, totals.monthlySavings);

  let topLever: string | null = null;
  let best = 0.5; // Ignore levers worth less than 50 cents a month.
  for (const lever of LEVER_ORDER) {
    if (totals.byLever[lever] > best) {
      best = totals.byLever[lever];
      topLever = LEVER_LABELS[lever];
    }
  }

  const first = lines[0]?.label?.trim() || "Untitled line";
  const workload = lines.length > 1 ? `${first} +${lines.length - 1} more` : first;
  const efficient = flag === "efficient";

  return {
    efficient,
    headline: efficient ? formatUsdWhole(totals.currentMonthly) : formatUsdWhole(totals.annualSavings),
    headlineCaption: efficient ? "a month, already well spent" : "saved a year on LLM spend",
    today: `${formatUsdWhole(totals.currentMonthly)}/mo`,
    optimised: `${formatUsdWhole(totals.optimisedMonthly)}/mo`,
    cut: share === null ? "—" : `${Math.round(share * 100)}%`,
    topLever,
    workload,
    issued: issuedFormat.format(issuedOn),
  };
}

/** What the pass says, for screen readers. */
export function badgeLabel(data: BadgeData): string {
  return data.efficient
    ? `Akiba cost pass: already efficient, ${data.today} today.`
    : `Akiba cost pass: ${data.headline} saved a year. Today ${data.today}, optimised ${data.optimised}.`;
}
