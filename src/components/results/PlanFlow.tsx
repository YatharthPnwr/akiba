import type { LineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { planNodes, shortName, type PlanNode } from "@/lib/results/present";
import { formatCount } from "@/lib/workload/fields";
import { ModelTile } from "../model/ModelLogo";

const ROLE: Record<PlanNode["role"], string> = { all: "", easy: "easy", rest: "hard" };

function ArrowHead({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 10 10" className={`absolute size-3 -translate-y-1/2 text-foreground ${className}`}>
      <path d="M.5 0L10 5 .5 10z" fill="currentColor" />
    </svg>
  );
}

/** Requests moving from one model to the next. */
function Arrow() {
  return (
    <div className="relative h-7 w-full">
      <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-foreground/30" />
      {/* Clipped, not hidden: a hidden overflow would be its own scroll timeline. */}
      <div className="absolute inset-y-0 right-3.5 left-0 overflow-clip">
        <div className="absolute inset-y-0 -left-full w-[200%] motion-safe:flow-on-scroll">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-accent ring-1 ring-[#14171f]/70"
              style={{ left: `${(i + 0.4) * (100 / 6)}%` }}
            />
          ))}
        </div>
      </div>
      <ArrowHead className="top-1/2 right-0" />
    </div>
  );
}

type Point = readonly [x: number, y: number];

/** A point on a cubic curve, t from 0 to 1. */
function curve([p0, p1, p2, p3]: readonly [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  const at = (i: 0 | 1) => u ** 3 * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t ** 3 * p3[i];
  return [at(0), at(1)];
}

/** Where the fork's two branches end, as a share of its height. */
const BRANCH = { easy: 25, rest: 75 };
const branch = (y: number) => [[0, 50], [50, 50], [40, y], [100, y]] as const;

/** One road splitting in two. Ten dots stand for all requests, so 30% is three of them. */
function Fork({ easyShare }: { easyShare: number }) {
  // Never round a real share down to no dots at all.
  const easy = Math.min(9, Math.max(1, Math.round(easyShare * 10)));
  const dots = ([["easy", easy], ["rest", 10 - easy]] as const).flatMap(([road, count]) =>
    Array.from({ length: count }, (_, i) => ({ road, at: curve(branch(BRANCH[road]), 0.34 + (0.56 * (i + 0.5)) / count) })),
  );
  return (
    <div className="relative h-full min-h-44 w-full">
      {/* The roads stop where the arrowheads start, however wide the card is. */}
      <div className="absolute inset-y-0 right-2.5 left-0">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path
            d={[BRANCH.easy, BRANCH.rest].map((y) => `M0 50C50 50 40 ${y} 100 ${y}`).join("")}
            fill="none"
            stroke="currentColor"
            strokeOpacity=".3"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {dots.map(({ road, at: [x, y] }) => (
          <span
            key={`${road}-${x}`}
            className={`absolute size-2 -translate-1/2 rounded-full sm:size-2.5 ${
              road === "easy" ? "bg-accent ring-1 ring-[#14171f]/70" : "bg-foreground"
            }`}
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        ))}
      </div>
      <ArrowHead className="top-1/4 right-0" />
      <ArrowHead className="top-3/4 right-0" />
    </div>
  );
}

function Caption({ name, out = false }: { name: string; out?: boolean }) {
  return (
    <span className={`max-w-28 text-center text-sm leading-tight ${out ? "text-muted-foreground line-through" : "font-semibold"}`}>
      {name}
    </span>
  );
}

/**
 * The plan for one line as a picture: today's model, an arrow, and the model or
 * models that take over. Hidden from screen readers, who get the same thing as
 * a sentence from the card. `keep` is for a bill too small to be worth a change:
 * the plan exists, but today's model stays.
 */
export function PlanFlow({ line, result, keep = false }: { line: WorkloadLine; result: LineResult; keep?: boolean }) {
  const current = getModel(line.modelId);
  const nodes = planNodes(result);
  const stays = nodes.some((n) => n.model.id === current.id);
  const saves = !keep && result.monthlySavings >= 0.5;

  const prices = (
    <>
      <span className={`text-lg tabular-nums ${saves ? "text-muted-foreground line-through decoration-2" : "font-semibold"}`}>
        {formatUsdWhole(result.currentMonthly)}
      </span>
      {saves && (
        <span className="price-tag font-display text-2xl leading-none tabular-nums">
          {formatUsdWhole(result.optimisedMonthly)}
        </span>
      )}
    </>
  );

  // One model, no change: a tile with a tick, and the price.
  if (keep || (stays && nodes.length === 1)) {
    return (
      <div aria-hidden className="flex items-center gap-5">
        <div className="flex flex-col items-center gap-2.5">
          <ModelTile model={current} state="keep" />
          <Caption name={shortName(current)} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <span className="font-display text-xl leading-tight">Keep it</span>
          <span className="flex items-center gap-3">{prices}</span>
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="grid grid-cols-[auto_minmax(2.5rem,1fr)_auto] items-center gap-x-3 sm:gap-x-5">
        <div className="flex flex-col items-center gap-2.5">
          <ModelTile model={current} state={stays ? "plain" : "out"} />
          <Caption name={shortName(current)} out={!stays} />
        </div>
        <div className="flex h-full flex-col justify-center gap-1">
          {nodes.length === 1 ? (
            <>
              <span className="text-center text-xs text-muted-foreground tabular-nums">
                {formatCount(line.requestsPerMonth)}
                <span className="max-sm:hidden"> requests</span>
              </span>
              <Arrow />
              <span className="text-xs">&nbsp;</span>
            </>
          ) : (
            <Fork easyShare={nodes.find((n) => n.role === "easy")?.share ?? 0.5} />
          )}
        </div>
        {nodes.length === 1 ? (
          <div className="flex flex-col items-center gap-2.5">
            <ModelTile model={nodes[0].model} state="in" />
            <Caption name={shortName(nodes[0].model)} />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {[...nodes].reverse().map((n) => (
              <div key={n.model.id} className="flex items-center gap-3">
                <ModelTile model={n.model} state={n.model.id === current.id ? "keep" : "in"} size="sm" />
                <span className="flex flex-col leading-tight">
                  <span className="font-display text-lg leading-none">
                    {Math.round(n.share * 100)}% <span className="font-sans text-sm">{ROLE[n.role]}</span>
                  </span>
                  <span className="mt-1 text-sm font-semibold">{shortName(n.model)}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">{prices}</div>
    </div>
  );
}
