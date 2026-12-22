import type { ReactNode } from "react";
import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { savingsShare } from "@/lib/results/present";
import { LeverChart } from "./LeverChart";
import { LineResultCard } from "./LineResultCard";

interface ResultsProps {
  lines: readonly WorkloadLine[];
  result: EngineResult;
  /** Optional hero visual (the savings badge) shown above the numbers. */
  badge?: ReactNode;
  /** Optional controls under the badge (Save & share on the live page). */
  actions?: ReactNode;
  /** Where the "talk to Meterline" and "price alerts" links point; omitted on shared pages. */
  ctaHref?: string;
}

/**
 * The results view. No hooks and no browser APIs, so the same component
 * renders live under the form and on the server for shared /r/[slug] pages.
 */
export function Results({ lines, result, badge, actions, ctaHref }: ResultsProps) {
  const { totals, flag } = result;
  const share = savingsShare(totals.currentMonthly, totals.monthlySavings);
  const percent = share === null ? null : Math.round(share * 100);

  return (
    <div className="flex flex-col gap-8">
      {badge}
      {actions}

      <div className="flex flex-col gap-4">
        {flag === "efficient" ? (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-muted-foreground">Good news</p>
            <p className="text-4xl font-semibold tracking-tight sm:text-5xl">You&apos;re already efficient</p>
            <p className="max-w-prose text-muted-foreground">
              We found less than $50 a month to save, so we won&apos;t pretend otherwise. Prices
              change often; a cheaper model may fit you next month.
            </p>
            {ctaHref && (
              <a href={ctaHref} className="mt-2 w-fit text-sm font-medium underline underline-offset-4 hover:no-underline">
                Tell me when prices drop
              </a>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-muted-foreground">You could save</p>
            <p className="text-5xl font-semibold tracking-tight sm:text-6xl">
              {formatUsdWhole(totals.annualSavings)}
              <span className="text-2xl font-medium text-muted-foreground sm:text-3xl"> a year</span>
            </p>
          </div>
        )}

        <dl className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-border p-3">
            <dt className="text-xs text-muted-foreground">Today</dt>
            <dd className="text-lg font-semibold sm:text-xl">{formatUsdWhole(totals.currentMonthly)}<span className="text-xs font-normal text-muted-foreground">/mo</span></dd>
          </div>
          <div className="rounded-lg border border-border p-3">
            <dt className="text-xs text-muted-foreground">With this plan</dt>
            <dd className="text-lg font-semibold sm:text-xl">{formatUsdWhole(totals.optimisedMonthly)}<span className="text-xs font-normal text-muted-foreground">/mo</span></dd>
          </div>
          <div className="rounded-lg border border-border p-3">
            <dt className="text-xs text-muted-foreground">Cut</dt>
            <dd className="text-lg font-semibold sm:text-xl">{percent === null ? "—" : `${percent}%`}</dd>
          </div>
        </dl>

        {flag === "high" && (
          <aside className="rounded-xl border border-foreground/20 bg-muted p-4 sm:p-5">
            <p className="font-semibold">That&apos;s worth a conversation.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Savings above $1,000 a month usually mean routing, caching and committed capacity set
              up together. Meterline does that for teams your size, and the 20% commit discount above
              is theirs.
            </p>
            {ctaHref && (
              <a href={ctaHref} className="mt-3 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                Talk to Meterline
              </a>
            )}
          </aside>
        )}
      </div>

      <LeverChart byLever={totals.byLever} />

      <section aria-labelledby="per-line-heading" className="flex flex-col gap-4">
        <h3 id="per-line-heading" className="text-base font-semibold">
          Line by line
        </h3>
        {result.lines.map((lineResult, i) => (
          <LineResultCard key={lineResult.lineId} line={lines[i]} result={lineResult} index={i} />
        ))}
      </section>
    </div>
  );
}
