import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { savingsShare } from "@/lib/results/present";
import { focusRing } from "../ui";
import { LeverChart } from "./LeverChart";
import { LineResultCard } from "./LineResultCard";

interface ResultsProps {
  lines: readonly WorkloadLine[];
  result: EngineResult;
  /**
   * Where the "talk to Meterline" and "price alerts" links point. Left out on
   * shared pages, where the reader isn't the one paying this bill.
   */
  ctaHref?: string;
}

function Figure({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="px-4 first:pl-0 last:pr-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">
        {value}
        {unit && <span className="text-sm font-normal text-muted-foreground"> {unit}</span>}
      </dd>
    </div>
  );
}

/**
 * The plan: the headline saving, where it comes from, and what to do with each
 * line. No hooks and no browser APIs, so the same component renders live under
 * the form and on the server for shared /r/[slug] pages.
 */
export function Results({ lines, result, ctaHref }: ResultsProps) {
  const { totals, flag } = result;
  const share = savingsShare(totals.currentMonthly, totals.monthlySavings);

  return (
    <div className="grid grid-cols-1 items-start gap-x-16 gap-y-12 lg:grid-cols-2">
      <div className="flex flex-col gap-10 lg:sticky lg:top-6">
        <div className="flex flex-col gap-6">
          {flag === "efficient" ? (
            <div className="flex flex-col items-start gap-3">
              <p className="font-display text-4xl leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
                {ctaHref ? "You're already efficient" : "Already efficient"}
              </p>
              <p className="max-w-prose text-muted-foreground text-pretty">
                We found less than $50 a month to save, and that isn&apos;t worth a migration. Prices
                change often, so a cheaper model may fit you later.
              </p>
              {ctaHref && (
                <a
                  href={ctaHref}
                  className={`inline-flex min-h-11 items-center rounded-md font-medium underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground ${focusRing}`}
                >
                  Tell me when that happens
                </a>
              )}
            </div>
          ) : (
            <p className="flex flex-col items-start gap-1">
              <span className="text-muted-foreground">{ctaHref ? "You could save" : "This bill could drop by"}</span>
              <span className="highlight -mx-1 px-2 pb-1 font-display text-5xl leading-tight tracking-[-0.02em] sm:text-6xl">
                {formatUsdWhole(totals.annualSavings)}
              </span>
              <span className="text-muted-foreground">a year, or {formatUsdWhole(totals.monthlySavings)} a month</span>
            </p>
          )}

          <dl className="grid grid-cols-3 divide-x divide-border">
            <Figure label="Today" value={formatUsdWhole(totals.currentMonthly)} unit="/mo" />
            <Figure label="After" value={formatUsdWhole(totals.optimisedMonthly)} unit="/mo" />
            <Figure label="Cut" value={share === null ? "None" : `${Math.round(share * 100)}%`} />
          </dl>
        </div>

        {flag === "high" && ctaHref && (
          <aside className="flex flex-col items-start gap-3 rounded-2xl bg-[#14171f] p-5 text-[#eef0f3] ring-1 ring-white/10 sm:p-6">
            <p className="font-display text-xl leading-snug">Worth a conversation</p>
            <p className="text-sm text-[#a7aebb] text-pretty">
              At more than $1,000 a month, it&apos;s worth having someone set up the routing, caching and
              committed pricing with you. Meterline does that, and the 20% commit line above is theirs.
            </p>
            <a
              href={ctaHref}
              className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#14171f]"
            >
              Talk to Meterline
            </a>
          </aside>
        )}

        <LeverChart byLever={totals.byLever} />
      </div>

      <div className="flex flex-col gap-4">
        {result.lines.map((lineResult, i) => (
          <LineResultCard key={lineResult.lineId} line={lines[i]} result={lineResult} index={i} />
        ))}
      </div>
    </div>
  );
}
