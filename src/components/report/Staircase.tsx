import type { CSSProperties } from "react";
import type { EngineResult } from "@/lib/engine";
import { formatUsd, formatUsdCompact, formatUsdWhole } from "@/lib/format";
import { billChange, LEVER_LABELS, LEVER_WORDS, staircase } from "@/lib/results/present";
import { LeverIcon } from "../model/LeverIcon";

/** The bill walking down the stairs. Ink is what's left, yellow is what a step took off, red is what it added. */
export function Staircase({ totals }: { totals: EngineResult["totals"] }) {
  const stairs = staircase(totals);
  const summary = stairs
    .map(({ key, bill, saving }) =>
      key === "today" || key === "after"
        ? `${key === "today" ? "Today" : "After"} ${formatUsdWhole(bill)} a month`
        : `${LEVER_LABELS[key]} ${billChange(saving)}`,
    )
    .join(", ");

  return (
    <div role="img" aria-label={summary} className="flex flex-1 items-start gap-1.5 sm:gap-3">
      {stairs.map(({ key, bill, saving, solidPct, changePct }) => {
        const end = key === "today" || key === "after";
        const label = key === "today" ? "Today" : key === "after" ? "After" : LEVER_WORDS[key];
        return (
          <div
            key={key}
            title={`${label}: ${end ? formatUsd(bill) : `${billChange(saving)}, leaves ${formatUsd(bill)}`} a month`}
            className="group flex min-w-0 flex-1 flex-col"
            style={{ "--solid": solidPct / 100, "--change": changePct / 100 } as CSSProperties}
          >
            {/* The value sits on top of the bar, so bars are measured against the height minus 2rem. */}
            <div className="flex h-60 flex-col justify-end sm:h-80">
              <span
                className={`mb-1.5 self-center text-center text-[11px] font-semibold whitespace-nowrap tabular-nums sm:text-sm ${
                  key === "after" ? "highlight px-1.5" : ""
                }`}
              >
                {/* Seven full prices don't fit across a phone. */}
                <span className="sm:hidden">
                  {end ? formatUsdCompact(bill) : `${saving > 0 ? "−" : "+"}${formatUsdCompact(Math.abs(saving))}`}
                </span>
                <span className="max-sm:hidden">{end ? formatUsdWhole(bill) : billChange(saving)}</span>
              </span>
              {changePct > 0 && (
                <div
                  className={`h-[calc((100%-2rem)*var(--change))] min-h-[3px] shrink-0 rounded-t-[4px] transition-opacity group-hover:opacity-85 ${
                    saving < 0 ? "bg-cost" : "crossed-out"
                  }`}
                />
              )}
              <div className={`h-[calc((100%-2rem)*var(--solid))] min-h-[3px] shrink-0 bg-foreground ${changePct > 0 ? "" : "rounded-t-[4px]"}`} />
            </div>
            <div className="flex flex-col items-center gap-1.5 border-t-2 border-foreground pt-2.5 text-center">
              {!end && <LeverIcon lever={key} />}
              <span className={`text-[11px] leading-tight sm:text-sm ${end ? "font-semibold" : "text-muted-foreground"}`}>
                {label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
