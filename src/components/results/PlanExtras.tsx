import type { LineResult } from "@/lib/engine";
import { METERLINE_COMMIT_DISCOUNT } from "@/lib/engine/plan";
import type { LeverKey, WorkloadLine } from "@/lib/engine/types";
import { billChange } from "@/lib/results/present";
import { LeverIcon } from "../model/LeverIcon";

const CELLS = 10;

/** A share as ten cells, so 70% is something you see. */
function Cells({ share }: { share: number }) {
  // Never round a real share down to nothing.
  const filled = share > 0 ? Math.max(1, Math.round(share * CELLS)) : 0;
  return (
    <span aria-hidden className="flex gap-[3px]">
      {Array.from({ length: CELLS }, (_, i) => (
        <span
          key={i}
          className={`h-3 flex-1 rounded-[3px] ${i < filled ? "bg-accent ring-1 ring-[#14171f]/55" : "bg-muted"}`}
        />
      ))}
    </span>
  );
}

/** The discounts that come on top of the model choice: caching, batch and the commit. */
export function PlanExtras({ line, result }: { line: WorkloadLine; result: LineResult }) {
  const about: Partial<Record<LeverKey, { share: number; label: string }>> = {
    caching: { share: line.cachedPrefixShare, label: "of the prompt reused" },
    batch: { share: line.deferrableShare, label: "can run overnight" },
    commit: { share: METERLINE_COMMIT_DISCOUNT, label: "off with Meterline" },
  };
  const rows = result.steps.flatMap((step) => {
    const extra = about[step.lever];
    return extra && step.applied && step.saving >= 0.5 ? [{ ...extra, lever: step.lever, saving: step.saving }] : [];
  });
  if (rows.length === 0) return null;

  return (
    <ul className="flex flex-col gap-3">
      {rows.map(({ lever, share, label, saving }) => (
        <li
          key={lever}
          className="grid grid-cols-[auto_minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[auto_11.5rem_minmax(0,1fr)_3.5rem]"
        >
          <LeverIcon lever={lever} />
          <span className="col-start-2 row-start-2 text-muted-foreground sm:row-start-1">
            {Math.round(share * 100)}% {label}
          </span>
          <Cells share={share} />
          <span className="text-right font-semibold tabular-nums">{billChange(saving)}</span>
        </li>
      ))}
    </ul>
  );
}
