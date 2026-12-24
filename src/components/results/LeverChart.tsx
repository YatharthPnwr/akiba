import { LEVER_ORDER, type EngineResult } from "@/lib/engine";
import { formatUsd, formatUsdWhole } from "@/lib/format";
import { billChange, chartSummary, LEVER_LABELS, LEVER_WORDS, waterfall } from "@/lib/results/present";
import { LeverIcon } from "../model/LeverIcon";

/**
 * The bill shrinking step by step. Ink bars are the bill today and after. Each
 * yellow bar is the part a lever takes off, starting where the last one ended,
 * and a red one is a step that adds cost. Every bar carries its value, and a
 * table view follows, so colour is never the only cue.
 */
export function LeverChart({ totals }: { totals: EngineResult["totals"] }) {
  const { byLever } = totals;
  const rows = waterfall(totals);
  const hasCost = LEVER_ORDER.some((k) => byLever[k] < -0.005);

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="font-semibold">
        Where the saving comes from <span className="font-normal text-muted-foreground">a month</span>
      </figcaption>

      <div role="img" aria-label={chartSummary(byLever, LEVER_ORDER)} className="flex flex-col gap-1">
        {rows.map(({ key, value, startPct, widthPct }) => {
          const bill = key === "today" || key === "after";
          const label = key === "today" ? "Today" : key === "after" ? "After" : LEVER_WORDS[key];
          const none = !bill && Math.abs(value) < 0.005;
          return (
            <div
              key={key}
              title={`${bill ? label : LEVER_LABELS[key]}: ${formatUsd(value)} a month`}
              className={`grid grid-cols-[8.25rem_1fr_4rem] items-center gap-3 rounded-md ${none ? "text-muted-foreground" : ""}`}
            >
              <span className={`flex items-center gap-2 text-sm ${bill ? "font-semibold" : ""}`}>
                {bill ? null : <LeverIcon lever={key} />}
                {label}
              </span>
              <div className="relative h-9 border-l border-foreground/25">
                {widthPct > 0 && (
                  <div
                    className={`absolute inset-y-1 min-w-[3px] rounded-[5px] motion-safe:transition-[left,width] motion-safe:duration-300 motion-safe:ease-out ${
                      bill ? "bg-foreground" : value < 0 ? "bg-cost" : "bg-accent ring-1 ring-[#14171f]/60 ring-inset"
                    }`}
                    style={{ left: `min(${startPct}%, 100% - 3px)`, width: `${widthPct}%` }}
                  />
                )}
              </div>
              <span className={`text-right text-sm tabular-nums ${none ? "" : "font-semibold"}`}>
                {bill ? formatUsdWhole(value) : billChange(value)}
              </span>
            </div>
          );
        })}
      </div>

      {hasCost && (
        <p className="text-sm text-muted-foreground">Red adds cost on its own. A later step more than makes up for it.</p>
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
