import type { LineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsd, formatUsdWhole } from "@/lib/format";
import { getModel, PROVIDER_NAMES } from "@/lib/pricing/catalog";
import { describeSaving, LEVER_LABELS, TIER_LABELS } from "@/lib/results/present";

interface LineResultCardProps {
  line: WorkloadLine;
  result: LineResult;
  index: number;
}

/** One workload line: today -> recommended, why, every step, and the top 3 models. */
export function LineResultCard({ line, result, index }: LineResultCardProps) {
  const current = getModel(line.modelId);
  const title = result.label || `Line ${index + 1}`;
  const saves = result.monthlySavings > 0.005;

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-base font-semibold">{title}</h4>
          <p className="text-sm text-muted-foreground">Today on {current.name}</p>
        </div>
        <p className="text-right text-sm">
          <span className="tabular-nums text-muted-foreground line-through decoration-1">
            {formatUsdWhole(result.currentMonthly)}
          </span>{" "}
          <span aria-hidden className="text-muted-foreground">→</span>{" "}
          <span className="font-semibold tabular-nums">{formatUsdWhole(result.optimisedMonthly)}</span>
          <span className="text-muted-foreground"> a month</span>
        </p>
      </header>

      <div className="flex flex-col gap-1">
        <p className="font-medium">{result.recommendation}</p>
        <p className="text-sm text-muted-foreground">{result.reason}</p>
        {saves && (
          <p className="text-sm font-medium">
            Saves {formatUsdWhole(result.monthlySavings)} a month ·{" "}
            {formatUsdWhole(result.monthlySavings * 12)} a year
          </p>
        )}
      </div>

      <details className="text-sm">
        <summary className="inline-flex min-h-10 cursor-pointer items-center rounded-md font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          How we got there
        </summary>
        <ol className="mt-2 flex flex-col gap-3">
          {result.steps.map((step) => (
            <li key={step.lever} className="flex flex-col gap-0.5 border-l-2 border-border pl-3">
              <span className="flex flex-wrap justify-between gap-2">
                <span className="font-medium">{LEVER_LABELS[step.lever]}</span>
                <span
                  className={`tabular-nums ${
                    step.saving < -0.005 ? "text-destructive" : step.saving > 0.005 ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {describeSaving(step.saving)}
                </span>
              </span>
              <span className="text-muted-foreground">{step.reason}</span>
            </li>
          ))}
        </ol>
      </details>

      {result.topOptions.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <caption className="mb-2 text-left text-sm font-medium">
              Cheapest models that meet your quality bar
            </caption>
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th scope="col" className="py-2 font-medium">Model</th>
                <th scope="col" className="py-2 font-medium">Rating for this task</th>
                <th scope="col" className="py-2 text-right font-medium">Best case a month</th>
              </tr>
            </thead>
            <tbody>
              {result.topOptions.map((option) => (
                <tr key={option.model.id} className="border-b border-border/60">
                  <th scope="row" className="py-2 font-normal">
                    {option.model.name}
                    <span className="block text-xs text-muted-foreground">
                      {PROVIDER_NAMES[option.model.provider]}
                      {option.model.id === line.modelId ? " · your current model" : ""}
                    </span>
                  </th>
                  <td className="py-2">{TIER_LABELS[option.tier]}</td>
                  <td className="py-2 text-right tabular-nums">{formatUsd(option.bestCaseMonthlyCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">
            Best case: with the caching and batch pricing each model offers, before the Meterline commit.
          </p>
        </div>
      )}
    </article>
  );
}
