import type { ReactNode } from "react";
import { LEVER_ORDER, type EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsd, formatUsdWhole } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { LEVER_LABELS, roundToTotal } from "@/lib/results/present";
import { PRICING_VERSION } from "@/lib/versions";
import { formatCount } from "@/lib/workload/fields";

/** Lines printed in full; the rest are summed up in one row. */
const MAX_LINES = 3;

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
/** "2026-12-24" -> "24 Dec 2026" */
const formatDay = (isoDay: string) => dayFormat.format(new Date(`${isoDay}T00:00:00Z`));

interface ReceiptProps {
  lines: readonly WorkloadLine[];
  result: EngineResult;
  /** Printed under the name, e.g. "Example bill". */
  title?: string;
  /** Some fields aren't valid numbers yet, so the figures are from before the edit. */
  onHold?: boolean;
  /** Version (an ISO day) of the price list behind these numbers. */
  pricesFrom?: string;
}

function Row({ label, value, strong = false }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "font-semibold" : ""}`}>
      <dt className="min-w-0">{label}</dt>
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * The bill as a shop receipt: today's cost per line, each lever as a discount,
 * and the new total. No hooks, so it renders on the server too.
 */
export function Receipt({ lines, result, title = "Your LLM bill", onHold = false, pricesFrom = PRICING_VERSION }: ReceiptProps) {
  const { totals, flag } = result;
  const shown = result.lines.slice(0, MAX_LINES);
  const rest = result.lines.slice(MAX_LINES);
  const [restCost, ...lineCosts] = roundToTotal(
    [rest.reduce((sum, l) => sum + l.currentMonthly, 0), ...shown.map((l) => l.currentMonthly)],
    totals.currentMonthly,
  );
  const savings = roundToTotal(
    LEVER_ORDER.map((k) => totals.byLever[k]),
    // What the printed totals differ by, so the column adds up to the cent.
    Math.round(totals.currentMonthly * 100) / 100 - Math.round(totals.optimisedMonthly * 100) / 100,
  );
  const levers = LEVER_ORDER.map((key, i) => ({ key, saving: savings[i] })).filter(({ saving }) => saving !== 0);

  return (
    <div className="relative">
      {/* Printer slot the paper comes out of. */}
      <div aria-hidden className="relative z-10 mx-2 h-3 rounded-full bg-[#14171f] shadow-[inset_0_-2px_3px_rgb(255_255_255/0.18),0_1px_2px_rgb(0_0_0/0.35)]" />
      <div className="-mx-4 -mt-1.5 overflow-hidden px-7 pb-12 sm:-mx-6 sm:px-9">
        <div className="drop-shadow-[0_10px_12px_rgb(20_23_31/0.16)] motion-safe:animate-[print_1100ms_steps(16,end)_both]">
          <div className="torn-paper px-5 pt-7 pb-8 font-mono text-[13px] leading-relaxed">
            <div className="text-center">
              <p aria-hidden className="font-display text-2xl leading-none tracking-tight">
                AKIBA
              </p>
              <p className="mt-2 text-ink-muted">{title}</p>
              <p className="text-xs text-ink-muted">Price list of {formatDay(pricesFrom)}</p>
            </div>

            <dl className="mt-4 flex flex-col gap-2.5 perforated pt-4">
              {shown.map((l, i) => (
                <div key={l.lineId}>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="min-w-0 truncate">{l.label || `Line ${i + 1}`}</dt>
                    <dd className="shrink-0 tabular-nums">{formatUsd(lineCosts[i])}</dd>
                  </div>
                  <p className="truncate text-xs text-ink-muted">
                    {getModel(lines[i].modelId).name}, {formatCount(lines[i].requestsPerMonth)} requests
                  </p>
                </div>
              ))}
              {rest.length > 0 && (
                <Row label={`${rest.length} more ${rest.length === 1 ? "line" : "lines"}`} value={formatUsd(restCost)} />
              )}
            </dl>

            <dl className="mt-4 flex flex-col gap-1 perforated pt-4">
              <Row strong label="Today, per month" value={formatUsd(totals.currentMonthly)} />
              {levers.map(({ key, saving }) => (
                <Row
                  key={key}
                  label={LEVER_LABELS[key]}
                  value={`${saving > 0 ? "−" : "+"}${formatUsd(Math.abs(saving))}`}
                />
              ))}
            </dl>

            <dl className="mt-4 perforated pt-4">
              <Row
                strong
                label="Could be"
                value={
                  <>
                    <del className="mr-1 font-normal text-ink-muted">
                      <span className="sr-only">instead of </span>
                      {formatUsdWhole(totals.currentMonthly)}
                    </del>{" "}
                    {formatUsd(totals.optimisedMonthly)}
                  </>
                }
              />
            </dl>

            <div className="mt-4 rounded-sm bg-accent px-3 py-3 text-center text-accent-foreground">
              {onHold ? (
                <p className="font-sans text-sm font-medium">On hold until every number is valid</p>
              ) : flag === "efficient" ? (
                <>
                  <p className="font-display text-xl leading-tight">Already efficient</p>
                  <p className="mt-1 text-xs">Nothing here is worth switching for</p>
                </>
              ) : (
                <>
                  <p className="text-xs">You save</p>
                  <p className="font-display text-[1.7rem] leading-tight tracking-tight">
                    {formatUsdWhole(totals.annualSavings)}
                    <span className="text-base"> a year</span>
                  </p>
                </>
              )}
            </div>

            <div aria-hidden className="mx-auto mt-5 h-9 w-4/5 barcode" />
            <p className="mt-2 text-center text-xs text-ink-muted">Thanks for shopping around.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
