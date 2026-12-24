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
                Less than $50 a month to save isn&apos;t worth a migration.
              </p>
              {ctaHref && (
                <a
                  href={ctaHref}
                  className={`inline-flex min-h-11 items-center rounded-md font-medium underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground ${focusRing}`}
                >
                  Tell me when prices drop for my stack
                </a>
              )}
            </div>
          ) : (
            <p className="flex flex-col items-start gap-1">
              <span className="text-muted-foreground">{ctaHref ? "You could save" : "This bill could drop by"}</span>
              <span className="highlight -mx-1 px-2 pb-1 font-display text-5xl leading-tight tracking-[-0.02em] sm:text-6xl">
                {formatUsdWhole(totals.annualSavings)}
              </span>
              <span className="text-muted-foreground">a year</span>
            </p>
          )}

          <dl className="flex flex-wrap items-center gap-x-4 gap-y-2 tabular-nums">
            <div>
              <dt className="sr-only">Today</dt>
              <dd className={`text-2xl sm:text-3xl ${flag === "efficient" ? "font-semibold" : "text-muted-foreground line-through decoration-2"}`}>
                {formatUsdWhole(totals.currentMonthly)}
              </dd>
            </div>
            <svg aria-hidden viewBox="0 0 32 12" className="h-3 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 6h29M25 1l5 5-5 5" />
            </svg>
            <div>
              <dt className="sr-only">After</dt>
              <dd className="text-2xl font-semibold sm:text-3xl">
                {formatUsdWhole(totals.optimisedMonthly)}
                <span className="text-base font-normal text-muted-foreground"> a month</span>
              </dd>
            </div>
            {flag !== "efficient" && share !== null && share >= 0.005 && (
              <div>
                <dt className="sr-only">Cut</dt>
                <dd className="rounded-full bg-foreground px-3 py-1 text-sm font-semibold text-background">
                  {Math.round(share * 100)}% less
                </dd>
              </div>
            )}
          </dl>
        </div>

        {flag === "high" && ctaHref && (
          <aside className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl bg-[#14171f] p-5 text-[#eef0f3] ring-1 ring-white/10 sm:p-6">
            <span aria-hidden className="-rotate-6 rounded-full border-[3px] border-accent px-3 py-2 font-display text-2xl leading-none text-accent">
              −20%
            </span>
            <p className="min-w-48 flex-1 text-sm text-[#c3c9d3] text-pretty">
              <span className="block text-base font-semibold text-white">Meterline can set this up</span>
              Routing, caching and their 20% commit discount.
            </p>
            <a
              href={ctaHref}
              className="inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#14171f]"
            >
              Talk to Meterline
            </a>
          </aside>
        )}

        <LeverChart totals={totals} />
      </div>

      <div className="flex flex-col gap-4">
        {result.lines.map((lineResult, i) => (
          <LineResultCard key={lineResult.lineId} line={lines[i]} result={lineResult} index={i} keep={flag === "efficient"} />
        ))}
      </div>
    </div>
  );
}
