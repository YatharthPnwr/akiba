import type { LineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { describeSaving, keepReason, LEVER_LABELS } from "@/lib/results/present";
import { LeverIcon } from "../model/LeverIcon";
import { cardClass } from "../ui";
import { OptionList } from "./OptionList";
import { PlanExtras } from "./PlanExtras";
import { PlanFlow } from "./PlanFlow";

interface LineResultCardProps {
  line: WorkloadLine;
  result: LineResult;
  index: number;
  /** Off when the picture is already on the page. */
  showFlow?: boolean;
  /** The whole bill is too small to be worth a change, so today's model stays. */
  keep?: boolean;
}

/** One workload line: the change as a picture, the discounts on top, the alternatives, and every step. */
export function LineResultCard({ line, result, index, showFlow = true, keep = false }: LineResultCardProps) {
  const title = result.label || `Line ${index + 1}`;
  const saves = !keep && result.monthlySavings >= 0.5;

  return (
    <article className={`${cardClass} flex flex-col gap-6 p-4 sm:p-6`}>
      <header className="flex items-start justify-between gap-4">
        <h3 className="line-clamp-2 min-w-0 text-lg leading-snug font-semibold break-words">{title}</h3>
        {saves && (
          <p className="highlight shrink-0 px-2 py-0.5 text-sm font-semibold tabular-nums">
            Save {formatUsdWhole(result.monthlySavings)}
            <span className="sr-only"> a month</span>
            <span aria-hidden>/mo</span>
          </p>
        )}
      </header>

      {showFlow && <PlanFlow line={line} result={result} keep={keep} />}
      <p className="-mt-2 text-sm text-muted-foreground text-pretty">
        <span className="sr-only">
          Today: {getModel(line.modelId).name}, {formatUsdWhole(result.currentMonthly)} a month.{" "}
          {keep ? "Keep it. " : `${result.recommendation} After: ${formatUsdWhole(result.optimisedMonthly)} a month. `}
        </span>
        {keep ? keepReason(line, result) : result.reason}
      </p>

      {!keep && <PlanExtras line={line} result={result} />}
      <OptionList line={line} result={result} title={title} />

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
        <ol className="flex flex-col gap-4 pt-1 pb-3">
          {result.steps.map((step) => (
            <li key={step.lever} className="grid grid-cols-[auto_1fr] gap-x-3">
              <LeverIcon lever={step.lever} className="mt-0.5 size-5" />
              <div className="flex flex-col gap-0.5">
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
              </div>
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}
