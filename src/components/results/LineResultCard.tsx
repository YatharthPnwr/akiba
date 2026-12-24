import type { LineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsd, formatUsdWhole } from "@/lib/format";
import { getModel, PROVIDER_NAMES } from "@/lib/pricing/catalog";
import { describeSaving, isUnrated, LEVER_LABELS, TIER_LABELS, tradeOff } from "@/lib/results/present";
import { cardClass } from "../ui";

interface LineResultCardProps {
  line: WorkloadLine;
  result: LineResult;
  index: number;
}

/** One workload line: what to do, why, the alternatives and what each costs you, and every step. */
export function LineResultCard({ line, result, index }: LineResultCardProps) {
  const current = getModel(line.modelId);
  const title = result.label || `Line ${index + 1}`;
  const saves = result.monthlySavings >= 0.5;

  return (
    <article className={`${cardClass} flex flex-col gap-5 p-4 sm:p-6`}>
      <header className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4 text-sm text-muted-foreground">
          <p className="min-w-0">
            {title}, on {current.name}
          </p>
          <p className="shrink-0 tabular-nums">
            {saves && (
              <>
                <del>
                  <span className="sr-only">From </span>
                  {formatUsdWhole(result.currentMonthly)}
                </del>{" "}
              </>
            )}
            <span className="font-semibold text-foreground">{formatUsdWhole(result.optimisedMonthly)}</span> a month
          </p>
        </div>
        <h3 className="text-xl leading-snug font-semibold text-balance">{result.recommendation}</h3>
        <p className="text-muted-foreground text-pretty">{result.reason}</p>
        {saves && (
          <p className="font-medium">
            Saves {formatUsdWhole(result.monthlySavings)} a month, {formatUsdWhole(result.monthlySavings * 12)} a year.
          </p>
        )}
      </header>

      {result.topOptions.length > 0 && (
        <section aria-label={`Models to consider for ${title}`} className="border-t border-border pt-4">
          <h4 className="text-sm font-semibold">Cheapest models that meet the quality bar</h4>
          {isUnrated(line) && (
            <p className="mt-1 text-sm text-muted-foreground text-pretty">
              {current.name} is a {current.legacy ? "legacy" : "preview"} model, so we don&apos;t rate it. Compare the
              answers yourself.
            </p>
          )}
          <ol className="mt-1 divide-y divide-border">
            {result.topOptions.map((option) => (
              <li key={option.model.id} className="flex flex-col gap-0.5 py-3 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="min-w-0">
                    <span className="font-medium">{option.model.name}</span>{" "}
                    <span className="text-muted-foreground">
                      {PROVIDER_NAMES[option.model.provider]}, {TIER_LABELS[option.tier].toLowerCase()}
                    </span>
                  </p>
                  <p className="shrink-0 font-medium tabular-nums">{formatUsd(option.bestCaseMonthlyCost)}</p>
                </div>
                <p className="text-muted-foreground text-pretty">{tradeOff(line, option)}</p>
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">
            A month, with the caching and batch prices each one offers, before the Meterline commit.
          </p>
        </section>
      )}

      <details className="group -mb-2 border-t border-border pt-2 text-sm">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          Show every step
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <ol className="flex flex-col gap-3 pt-1 pb-3">
          {result.steps.map((step) => (
            <li key={step.lever} className="flex flex-col gap-0.5">
              <span className="flex flex-wrap justify-between gap-x-3">
                <span className="font-medium">{LEVER_LABELS[step.lever]}</span>
                <span
                  className={`tabular-nums ${
                    step.saving < -0.005 ? "text-destructive" : step.saving > 0.005 ? "" : "text-muted-foreground"
                  }`}
                >
                  {describeSaving(step.saving)}
                </span>
              </span>
              <span className="text-muted-foreground text-pretty">{step.reason}</span>
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}
