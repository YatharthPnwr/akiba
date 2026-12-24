import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { savingsShare } from "@/lib/results/present";
import { Receipt } from "../Receipt";
import { LineResultCard } from "../results/LineResultCard";
import { PlanFlow } from "../results/PlanFlow";
import { focusRing } from "../ui";
import { HundredSquares } from "./HundredSquares";
import { Panel } from "./Panel";
import { PriceLadder } from "./PriceLadder";
import { Staircase } from "./Staircase";
import { YearChart } from "./YearChart";

interface ChartsProps {
  lines: readonly WorkloadLine[];
  result: EngineResult;
  /** The day the prices were checked. */
  pricesFrom: string;
}

/**
 * The report in pictures. The reasons, the options and every step are one click
 * away. A bill that is already fine only gets the price comparison: charts of a
 * saving we just called too small would say the opposite.
 */
export function Charts({ lines, result, pricesFrom }: ChartsProps) {
  const { totals } = result;
  const efficient = result.flag === "efficient";
  const rows = result.lines.map((line, i) => ({ result: line, input: lines.find((l) => l.id === line.lineId) ?? lines[i] }));
  const biggest = rows.reduce((best, r) => (r.result.monthlySavings > best.result.monthlySavings ? r : best), rows[0]);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {!efficient && (
          <>
            <Panel title="Step by step" note="The bill a month, after each change" className="lg:col-span-7">
              <Staircase totals={totals} />
            </Panel>
            <Panel title="Of every $100" className="lg:col-span-5">
              <HundredSquares saved={savingsShare(totals.currentMonthly, totals.monthlySavings) ?? 0} />
            </Panel>
            <Panel title="A year from now" note="If usage stays the same. Slide across it." className="lg:col-span-7">
              <YearChart today={totals.currentMonthly} after={totals.optimisedMonthly} />
            </Panel>
          </>
        )}
        <Panel
          title="Same job, other models"
          note={`${biggest.result.label ? `${biggest.result.label}, a` : "A"} month, before the 20% commit`}
          className={efficient ? "lg:col-span-12" : "lg:col-span-5"}
        >
          <PriceLadder line={biggest.input} result={biggest.result} keep={efficient} />
        </Panel>
        {!efficient && rows.map(({ input, result: line }, i) => (
          <Panel
            key={line.lineId}
            title={line.label || `Line ${i + 1}`}
            // An odd one out at the end fills the row.
            className={rows.length % 2 === 1 && i === rows.length - 1 ? "lg:col-span-12" : "lg:col-span-6"}
          >
            <PlanFlow line={input} result={line} />
          </Panel>
        ))}
      </div>

      <details className="group">
        <summary
          className={`mx-auto flex min-h-12 w-fit cursor-pointer list-none items-center gap-2.5 rounded-xl border border-border bg-card px-5 font-semibold hover:border-foreground/40 [&::-webkit-details-marker]:hidden ${focusRing}`}
        >
          See the full plan
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="size-4 transition-transform group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </summary>
        <div className="grid grid-cols-1 items-start gap-6 pt-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-6">
            {rows.map(({ input, result: line }, i) => (
              <LineResultCard key={line.lineId} line={input} result={line} index={i} showFlow={efficient} keep={efficient} />
            ))}
          </div>
          <Receipt lines={lines} result={result} title="Shared LLM bill" pricesFrom={pricesFrom} />
        </div>
      </details>
    </div>
  );
}
