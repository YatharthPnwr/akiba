"use client";

import { useId } from "react";
import { currentMonthlyCost } from "@/lib/engine/cost";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { formatCount } from "@/lib/workload/fields";
import { ModelTile } from "../model/ModelLogo";
import { cardClass, quietButton } from "../ui";
import { LineFields } from "./LineFields";

interface LineEditorProps {
  line: WorkloadLine;
  index: number;
  open: boolean;
  onToggle: () => void;
  onChange: (line: WorkloadLine) => void;
  onFieldValidity: (field: keyof WorkloadLine, valid: boolean) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  canDuplicate: boolean;
  canRemove: boolean;
}

/** One workload line: a one-row summary that opens into the full form. */
export function LineEditor({
  line,
  index,
  open,
  onToggle,
  onChange,
  onFieldValidity,
  onDuplicate,
  onRemove,
  canDuplicate,
  canRemove,
}: LineEditorProps) {
  const id = useId();
  const title = line.label || `Line ${index + 1}`;
  const model = getModel(line.modelId);

  return (
    <section aria-labelledby={`${id}-title`} className={cardClass}>
      <h3 id={`${id}-title`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${id}-fields`}
          className="flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-5"
        >
          <ModelTile model={model} size="sm" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-semibold">{title}</span>
            <span className="truncate text-sm font-normal text-muted-foreground">
              {model.name}, {formatCount(line.requestsPerMonth)} requests a month
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block font-semibold tabular-nums">{formatUsd(currentMonthlyCost(line, model))}</span>
            <span className="block text-xs font-normal text-muted-foreground">a month</span>
          </span>
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </h3>

      {/* Kept mounted while closed, so text being typed isn't lost. */}
      <div id={`${id}-fields`} hidden={!open} className="border-t border-border px-4 pt-5 pb-3 sm:px-5">
        <LineFields line={line} onChange={onChange} onFieldValidity={onFieldValidity} />
        <div className="mt-3 flex justify-end gap-1">
          <button type="button" className={quietButton} onClick={onDuplicate} disabled={!canDuplicate} aria-label={`Duplicate ${title}`}>
            Duplicate
          </button>
          <button type="button" className={quietButton} onClick={onRemove} disabled={!canRemove} aria-label={`Remove ${title}`}>
            Remove
          </button>
        </div>
      </div>
    </section>
  );
}
