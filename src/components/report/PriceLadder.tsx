import type { CSSProperties } from "react";
import type { LineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { planNodes, shortName } from "@/lib/results/present";
import { ModelTile } from "../model/ModelLogo";

/** What the same job costs on today's model and on the three cheapest that are good enough for it. */
export function PriceLadder({ line, result, keep = false }: { line: WorkloadLine; result: LineResult; keep?: boolean }) {
  const current = getModel(line.modelId);
  const picked = new Set(keep ? [current.id] : planNodes(result).map((n) => n.model.id));
  const columns = [
    { key: "today", model: current, cost: result.currentMonthly, label: "Today", state: keep ? "keep" : picked.has(current.id) ? "plain" : "out" } as const,
    ...result.topOptions.map(({ model, bestCaseMonthlyCost }) => ({
      key: model.id,
      model,
      cost: bestCaseMonthlyCost,
      label: shortName(model),
      state: !keep && picked.has(model.id) ? ("in" as const) : ("plain" as const),
    })),
  ];
  const max = Math.max(...columns.map((c) => c.cost)) || 1;

  return (
    <div
      role="img"
      aria-label={columns.map((c) => `${c.key === "today" ? `${c.model.name}, used today` : c.model.name}: ${formatUsdWhole(c.cost)} a month`).join("; ")}
      className="flex flex-1 items-start gap-2 sm:gap-4"
    >
      {columns.map(({ key, model, cost, label, state }) => (
        <div
          key={key}
          title={`${model.name}: ${formatUsdWhole(cost)} a month`}
          className="flex min-w-0 flex-1 flex-col"
          style={{ "--height": cost / max } as CSSProperties}
        >
          {/* The logo and the price sit on top of the bar and take up 7rem. */}
          <div className="flex h-80 flex-col items-center justify-end">
            <ModelTile model={model} state={state} size="fork" />
            <span className="mt-3 mb-1.5 text-sm font-semibold tabular-nums">{formatUsdWhole(cost)}</span>
            <div className={`h-[calc((100%-7rem)*var(--height))] min-h-[3px] w-full shrink-0 rounded-t-[4px] ${state === "in" ? "bg-accent ring-1 ring-[#14171f]/60 ring-inset" : "bg-foreground"}`} />
          </div>
          <span className={`border-t-2 border-foreground pt-2.5 text-center text-xs leading-tight sm:text-sm ${key === "today" || state === "in" ? "font-semibold" : "text-muted-foreground"}`}>
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
