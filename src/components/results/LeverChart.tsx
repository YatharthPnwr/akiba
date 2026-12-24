import { LEVER_ORDER } from "@/lib/engine";
import type { LeverKey } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";
import { chartSummary, divergingBars, LEVER_LABELS, signedSaving } from "@/lib/results/present";

interface LeverChartProps {
  byLever: Record<LeverKey, number>;
}

/**
 * Monthly saving per lever as bars from a shared zero line: to the right for a
 * saving, to the left and red for a step that adds cost. Every bar carries its
 * value, and a table view follows, so colour is never the only cue.
 */
export function LeverChart({ byLever }: LeverChartProps) {
  const values = LEVER_ORDER.map((k) => byLever[k]);
  const { baselinePct, bars } = divergingBars(values);
  const hasCost = values.some((v) => v < -0.005);

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-col gap-0.5">
        <span className="font-semibold">Where the saving comes from</span>
        <span className="text-sm text-muted-foreground">
          Dollars a month, each step measured on what the last one left
        </span>
      </figcaption>

      <div role="img" aria-label={chartSummary(byLever, LEVER_ORDER)} className="flex flex-col gap-1.5">
        {LEVER_ORDER.map((lever, i) => {
          const v = values[i];
          const bar = bars[i];
          const negative = v < 0;
          return (
            <div
              key={lever}
              className="group grid grid-cols-[9.5rem_1fr_3.75rem] items-center gap-3 rounded-md sm:grid-cols-[11rem_1fr_4.5rem]"
              title={`${LEVER_LABELS[lever]}: ${formatUsd(v)} a month`}
            >
              <span className="text-sm text-muted-foreground group-hover:text-foreground">{LEVER_LABELS[lever]}</span>
              <div className="relative h-7">
                {/* Zero line: hairline, recessive. */}
                <div aria-hidden className="absolute inset-y-0 w-px bg-foreground/25" style={{ left: `${baselinePct}%` }} />
                {bar.widthPct > 0 && (
                  <div
                    aria-hidden
                    className={`absolute top-1.5 h-4 ${
                      negative ? "rounded-l bg-cost" : "rounded-r bg-saving"
                    } motion-safe:transition-[left,width] motion-safe:duration-300 motion-safe:ease-out`}
                    style={{ left: `${bar.startPct}%`, width: `${bar.widthPct}%` }}
                  />
                )}
              </div>
              <span className="text-right text-sm font-medium tabular-nums">{signedSaving(v)}</span>
            </div>
          );
        })}
      </div>

      {hasCost && (
        <p className="text-sm text-muted-foreground">
          A red bar is a step that costs more on its own. A later step more than makes up for it.
        </p>
      )}

      <details className="text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Show as a table
        </summary>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th scope="col" className="py-2 font-medium">Step</th>
              <th scope="col" className="py-2 text-right font-medium">Saving a month</th>
            </tr>
          </thead>
          <tbody>
            {LEVER_ORDER.map((lever) => (
              <tr key={lever} className="border-b border-border">
                <th scope="row" className="py-2 font-normal">{LEVER_LABELS[lever]}</th>
                <td className="py-2 text-right tabular-nums">{formatUsd(byLever[lever])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
