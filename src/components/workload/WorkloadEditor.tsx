"use client";

import { currentMonthlyCost } from "@/lib/engine/cost";
import { LIMITS } from "@/lib/engine/schema";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { newLine } from "@/lib/workload/lines";
import type { WorkloadSnapshot } from "@/lib/workload/store";
import { secondaryButton, sectionHeading } from "../ui";
import { LineEditor } from "./LineEditor";
import type { useInvalidFields } from "./useInvalidFields";

export const WORKLOAD_ANCHOR = "workload";

interface WorkloadEditorProps {
  workload: WorkloadSnapshot;
  onChange: (lines: WorkloadLine[]) => void;
  /** The line whose form is open, if any. */
  openId: string | null;
  onOpen: (id: string | null) => void;
  invalid: ReturnType<typeof useInvalidFields>;
}

/** A unique line id. Only called from event handlers, never during render. */
function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `line-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function focusLine(id: string) {
  requestAnimationFrame(() => document.getElementById(`line-${id}-label`)?.focus());
}

/** Every workload line, editable. Changes go straight to the store and the receipt. */
export function WorkloadEditor({ workload, onChange, openId, onOpen, invalid }: WorkloadEditorProps) {
  const { lines, status, persisted } = workload;
  const full = lines.length >= LIMITS.linesPerWorkload;
  const total = lines.reduce((sum, l) => sum + currentMonthlyCost(l, getModel(l.modelId)), 0);

  function openAndFocus(id: string) {
    onOpen(id);
    focusLine(id);
  }

  function add() {
    const line = newLine(makeId());
    onChange([...lines, line]);
    openAndFocus(line.id);
  }

  function duplicate(index: number) {
    const source = lines[index];
    const copy: WorkloadLine = {
      ...source,
      id: makeId(),
      label: source.label ? `${source.label} (copy)`.slice(0, LIMITS.labelLength) : undefined,
    };
    onChange([...lines.slice(0, index + 1), copy, ...lines.slice(index + 1)]);
    openAndFocus(copy.id);
  }

  function remove(index: number) {
    const { id } = lines[index];
    onChange(lines.filter((_, i) => i !== index));
    invalid.forgetLine(id);
    onOpen(null);
    requestAnimationFrame(() => document.getElementById("add-line")?.focus());
  }

  return (
    <section id={WORKLOAD_ANCHOR} aria-labelledby="workload-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 id="workload-heading" className={sectionHeading}>
          {status === "starter" ? "Or start from this example" : "Your workload"}
        </h2>
        <p className="text-muted-foreground text-pretty">
          {status === "starter"
            ? "Open it and change anything. The receipt updates as you type."
            : "One line for each feature that calls a model. The receipt updates as you type."}
        </p>
      </div>

      {status === "reset" && (
        <p role="status" className="rounded-xl bg-notice px-4 py-3 text-sm text-notice-foreground">
          We couldn&apos;t read your saved workload, probably because it&apos;s from an older version. Here&apos;s
          the example instead.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {lines.map((line, index) => (
          <LineEditor
            key={line.id}
            line={line}
            index={index}
            open={openId === line.id}
            onToggle={() => onOpen(openId === line.id ? null : line.id)}
            onChange={(next) => onChange(lines.map((l, i) => (i === index ? next : l)))}
            onFieldValidity={(field, valid) => invalid.setValidity(line.id, field, valid)}
            onDuplicate={() => duplicate(index)}
            onRemove={() => remove(index)}
            canDuplicate={!full}
            canRemove={lines.length > 1}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button id="add-line" type="button" onClick={add} disabled={full} className={secondaryButton}>
          {full ? `${LIMITS.linesPerWorkload} lines is the maximum` : "Add a line"}
        </button>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {invalid.count > 0 ? (
            "Some numbers aren't valid yet, so the total is on hold."
          ) : (
            <>
              Today: <span className="font-semibold text-foreground tabular-nums">{formatUsd(total)}</span> a month
            </>
          )}
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        {persisted
          ? "Saved in this browser only, until you choose to share it."
          : "This browser won't let us save, so your changes last until you close the tab."}
      </p>
    </section>
  );
}
