import type { ReactNode } from "react";
import type { EngineResult, LineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsd, formatUsdWhole } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { LEVER_WORDS, planNodes, receiptLevers, roundToTotal, shortName, type PlanNode } from "@/lib/results/present";
import { PRICING_VERSION } from "@/lib/versions";
import { formatCount } from "@/lib/workload/fields";
import { LeverIcon } from "./model/LeverIcon";
import { ModelTile } from "./model/ModelLogo";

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

const titleOf = (line: LineResult, index: number) => line.label || `Line ${index + 1}`;

function Row({ label, value, strong = false }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-center gap-2 ${strong ? "font-semibold" : ""}`}>
      <dt className="shrink-0">{label}</dt>
      <span aria-hidden className="mt-2 h-0 flex-1 border-b-2 border-dotted border-ink/25" />
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  );
}

/** The line is drawn once the paper has stopped moving. */
const STRIKE = "motion-safe:animate-[strike_380ms_1250ms_ease-out_both]";

function PrintedArrow({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 10"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 5h21M18 1l4 4-4 4" />
    </svg>
  );
}

interface SwapProps {
  line: WorkloadLine;
  result: LineResult;
  title: string;
  /** The bill is too small to be worth a change, so today's model stays. */
  keep: boolean;
}

/** Where the line's requests go, or today's model alone when it stays. */
const nodesFor = ({ line, result, keep }: Pick<SwapProps, "line" | "result" | "keep">): PlanNode[] =>
  keep ? [{ model: getModel(line.modelId), share: 1, role: "all" }] : planNodes(result);

/** What a screen reader hears instead of the two pictures below. */
function SwapText({ line, result, keep }: Pick<SwapProps, "line" | "result" | "keep">) {
  return (
    <span className="sr-only">
      {getModel(line.modelId).name}, {formatCount(line.requestsPerMonth)} requests a month. {keep ? "Keep it." : result.recommendation}
    </span>
  );
}

/** A bill with one line has room for the swap to be the main thing on the paper. */
function BigSwap({ line, result, title, keep }: SwapProps) {
  const current = getModel(line.modelId);
  const next = nodesFor({ line, result, keep });
  const stays = next.some((n) => n.model.id === current.id);
  const only = stays && next.length === 1;
  const forked = next.length > 1;
  const tile = forked ? "fork" : "lg";
  const column = `flex flex-col items-center gap-2 ${forked ? "w-[4.25rem]" : "w-20"}`;
  const name = `text-center leading-tight ${forked ? "text-[11px]" : "text-xs"}`;
  return (
    <li className="flex flex-col items-center gap-4">
      <span className="max-w-full truncate">{title}</span>
      <SwapText line={line} result={result} keep={keep} />
      <div aria-hidden className={`flex w-full items-start justify-center ${forked ? "gap-2" : "gap-4"}`}>
        <div className={column}>
          <ModelTile model={current} size={tile} mono state={only ? "keep" : stays ? "plain" : "out"} strike={STRIKE} />
          <span className={`${name} ${only || stays ? "font-semibold" : "text-ink-muted line-through"}`}>{shortName(current)}</span>
        </div>
        {!only && (
          <>
            <PrintedArrow className={forked ? "mt-6 h-2.5 w-6" : "mt-7 h-3.5 w-9"} />
            {next.map((n) => (
              <div key={n.model.id} className={column}>
                <ModelTile model={n.model} size={tile} mono state={n.model.id === current.id ? "keep" : "in"} />
                <span className={`${name} font-semibold`}>
                  {forked && <span className="block text-sm">{Math.round(n.share * 100)}%</span>}
                  {shortName(n.model)}
                </span>
              </div>
            ))}
          </>
        )}
      </div>
    </li>
  );
}

/** One of several lines: the same swap in one row. */
function SwapRow({ line, result, title, keep, cost }: SwapProps & { cost: number }) {
  const current = getModel(line.modelId);
  const next = nodesFor({ line, result, keep });
  const stays = next.some((n) => n.model.id === current.id);
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="min-w-0 truncate">{title}</span>
        <span className="shrink-0 tabular-nums">{formatUsd(cost)}</span>
      </div>
      <SwapText line={line} result={result} keep={keep} />
      <div aria-hidden className="flex items-center gap-2 text-[11px]">
        <ModelTile model={current} size="sm" mono state={stays ? "plain" : "out"} strike={STRIKE} />
        {!(stays && next.length === 1) && (
          <>
            <PrintedArrow className="h-2.5 w-6" />
            {next.map((n) => (
              <ModelTile key={n.model.id} model={n.model} size="sm" mono state={n.model.id === current.id ? "plain" : "in"} />
            ))}
          </>
        )}
        <span className="min-w-0 leading-tight font-semibold">
          {next.map((n) => (
            <span key={n.model.id} className="block truncate">
              {n.role !== "all" && `${Math.round(n.share * 100)}% `}
              {shortName(n.model)}
            </span>
          ))}
        </span>
      </div>
    </li>
  );
}

/**
 * The bill as a shop receipt: each line's model crossed out next to its
 * replacement, each lever as a discount, and the new total. No hooks, so it
 * renders on the server too.
 */
export function Receipt({ lines, result, title = "Your LLM bill", onHold = false, pricesFrom = PRICING_VERSION }: ReceiptProps) {
  const { totals, flag } = result;
  const shown = result.lines.slice(0, MAX_LINES);
  const rest = result.lines.slice(MAX_LINES);
  const [restCost, ...lineCosts] = roundToTotal(
    [rest.reduce((sum, l) => sum + l.currentMonthly, 0), ...shown.map((l) => l.currentMonthly)],
    totals.currentMonthly,
  );
  const keep = flag === "efficient";
  const levers = receiptLevers(totals);
  const left = totals.currentMonthly > 0 ? totals.optimisedMonthly / totals.currentMonthly : 1;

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
              <p className="mt-2 text-xs text-ink-muted">
                {title}, {formatDay(pricesFrom)} prices
              </p>
            </div>

            <ul className="mt-4 flex flex-col gap-3.5 perforated pt-4">
              {result.lines.length === 1 ? (
                <BigSwap line={lines[0]} result={shown[0]} title={titleOf(shown[0], 0)} keep={keep} />
              ) : (
                shown.map((l, i) => (
                  <SwapRow key={l.lineId} line={lines[i]} result={l} title={titleOf(l, i)} keep={keep} cost={lineCosts[i]} />
                ))
              )}
              {rest.length > 0 && (
                <li className="flex justify-between gap-4">
                  <span>
                    +{rest.length} more {rest.length === 1 ? "line" : "lines"}
                  </span>
                  <span className="tabular-nums">{formatUsd(restCost)}</span>
                </li>
              )}
            </ul>

            <dl className="mt-4 flex flex-col gap-1.5 perforated pt-4">
              <Row label={<span className="font-semibold">Today</span>} value={formatUsd(totals.currentMonthly)} strong />
              {levers.map(({ key, saving }) => (
                <Row
                  key={key}
                  label={
                    <span className="flex items-center gap-2">
                      <LeverIcon lever={key} className="size-[1.1rem]" />
                      {LEVER_WORDS[key]}
                    </span>
                  }
                  value={`${saving > 0 ? "−" : "+"}${formatUsd(Math.abs(saving))}`}
                />
              ))}
              <Row label={<span className="font-semibold">Could be</span>} value={formatUsd(totals.optimisedMonthly)} strong />
            </dl>

            {/* The whole bar is today's bill. The solid end is what would be left. */}
            {!keep && (
              <div aria-hidden className="mt-4 flex h-5 overflow-hidden rounded-[4px] ring-1 ring-ink">
                <div className="min-w-[3px] bg-ink" style={{ width: `${left * 100}%` }} />
                <div className="flex-1 crossed-out" />
              </div>
            )}

            <div className="mt-4 rounded-sm bg-accent px-3 py-3 text-center text-accent-foreground">
              {onHold ? (
                <p className="font-sans text-sm font-medium">On hold until every number is valid</p>
              ) : keep ? (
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
          </div>
        </div>
      </div>
    </div>
  );
}
