import type { LineResult } from "@/lib/engine";
import type { Tier, WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { getModel, PROVIDER_NAMES } from "@/lib/pricing/catalog";
import { isUnrated, TIER_LABELS, tradeOff, tradeOffTags, type TradeOffTag } from "@/lib/results/present";
import { ModelTile } from "../model/ModelLogo";

const PIPS: Record<Tier, number> = { unsuitable: 0, workable: 1, strong: 2, frontier: 3 };

/** Quality tier as one to three filled dots, with its name. */
function Quality({ tier }: { tier: Tier }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span aria-hidden className="flex gap-0.5">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`size-2 rounded-full ${n <= PIPS[tier] ? "bg-foreground" : "bg-foreground/20"}`} />
        ))}
      </span>
      {TIER_LABELS[tier]}
    </span>
  );
}

const TAG_ICON: Record<TradeOffTag["kind"], string> = {
  up: "M6 10V2.5M2.8 5.5L6 2.3l3.2 3.2",
  down: "M6 2v7.5M2.8 6.5L6 9.7l3.2-3.2",
  same: "M2.5 4.5h7M2.5 7.5h7",
  move: "M2 6h7.5M6.5 3l3 3-3 3",
  stay: "M2.5 6.3l2.4 2.4L9.7 3.6",
};

function Tag({ tag }: { tag: TradeOffTag }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
      <svg
        aria-hidden
        viewBox="0 0 12 12"
        className="size-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={TAG_ICON[tag.kind]} />
      </svg>
      {tag.label}
    </span>
  );
}

/** The three cheapest models that would do: price against today's bill, quality, and what you trade. */
export function OptionList({ line, result, title }: { line: WorkloadLine; result: LineResult; title: string }) {
  if (result.topOptions.length === 0) return null;
  const today = Math.max(result.currentMonthly, ...result.topOptions.map((o) => o.bestCaseMonthlyCost)) || 1;

  return (
    <section aria-label={`Models to consider for ${title}`} className="border-t border-border pt-4">
      <h4 className="flex items-baseline justify-between gap-3 text-sm font-semibold">
        Top 3 models
        <span className="text-xs font-normal text-muted-foreground">a month, before the 20% commit</span>
      </h4>
      <ol className="mt-1 divide-y divide-border">
        {result.topOptions.map((option) => (
          <li key={option.model.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 py-3.5">
            <ModelTile model={option.model} size="sm" />
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-semibold">
                  {option.model.name}
                  <span className="sr-only">, {PROVIDER_NAMES[option.model.provider]}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">{formatUsdWhole(option.bestCaseMonthlyCost)}</span>
              </div>
              {/* The track is today's bill for this line; the bar is what this model would leave of it. */}
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full min-w-1 rounded-full bg-foreground"
                  style={{ width: `${(option.bestCaseMonthlyCost / today) * 100}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5" title={tradeOff(line, option)}>
                <Quality tier={option.tier} />
                {tradeOffTags(line, option).map((tag) => (
                  <Tag key={tag.label} tag={tag} />
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {isUnrated(line) && (
        <p className="text-xs text-muted-foreground">
          We don&apos;t rate {getModel(line.modelId).name} ({getModel(line.modelId).legacy ? "legacy" : "preview"}), so
          compare the answers yourself.
        </p>
      )}
    </section>
  );
}
