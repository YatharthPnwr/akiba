"use client";

import { useId, useState, type ReactNode } from "react";
import type { WorkloadLine } from "@/lib/engine/types";
import { DEFAULT_EASY_SHARE } from "@/lib/engine/levers";
import type { DraftLine, GuessableField, IntakeDraft } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";
import { formatCount, formatPercent } from "@/lib/workload/fields";
import { QUALITY_OPTIONS, TASK_LABELS } from "@/lib/workload/lines";
import { ModelTile } from "../model/ModelLogo";
import { cardClass, primaryButton, quietButton, secondaryButton, sectionHeading } from "../ui";
import { LineFields } from "./LineFields";
import { useInvalidFields } from "./useInvalidFields";

export const REVIEW_HEADING_ID = "review-heading";

interface ReviewDraftProps {
  draft: IntakeDraft;
  /** The workload is still the example, so there is nothing to add to. */
  replaceOnly: boolean;
  /** How many more lines fit in the current workload. */
  room: number;
  onConfirm: (lines: WorkloadLine[], mode: "replace" | "add") => void;
  onDiscard: () => void;
}

function Fact({ label, estimated, children }: { label: string; estimated?: boolean; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium tabular-nums">
        {estimated ? <mark className="highlight -mx-1 px-1">{children}</mark> : children}
        {estimated && <span className="sr-only"> (our estimate)</span>}
      </dd>
    </div>
  );
}

/**
 * The step between the AI reading a description and anything being priced:
 * every value it filled in, with our estimates marked, editable in place.
 */
export function ReviewDraft({ draft, replaceOnly, room, onConfirm, onDiscard }: ReviewDraftProps) {
  const id = useId();
  const [items, setItems] = useState<DraftLine[]>(draft.lines);
  const [editing, setEditing] = useState<ReadonlySet<string>>(() => new Set());
  const invalid = useInvalidFields();
  const estimates = items.reduce((n, d) => n + d.guessed.length, 0);
  const fits = items.length <= room;

  function update(index: number, line: WorkloadLine) {
    setItems((prev) =>
      prev.map((d, i) =>
        // Once the visitor changes an estimated field, it is theirs.
        i === index ? { ...d, line, guessed: d.guessed.filter((f) => d.line[f] === line[f]) } : d,
      ),
    );
  }

  function toggle(lineId: string) {
    setEditing((prev) => {
      const next = new Set(prev);
      if (next.has(lineId)) next.delete(lineId);
      else next.add(lineId);
      return next;
    });
  }

  const confirm = (mode: "replace" | "add") => onConfirm(items.map((d) => d.line), mode);

  return (
    <section
      aria-labelledby={REVIEW_HEADING_ID}
      className="flex flex-col gap-4 motion-safe:animate-[rise_260ms_cubic-bezier(0.2,0.8,0.2,1)]"
    >
      <div className="flex flex-col gap-2">
        <h2 id={REVIEW_HEADING_ID} tabIndex={-1} className={`${sectionHeading} scroll-mt-6 focus:outline-none`}>
          Is this right?
        </h2>
        <p className="text-muted-foreground text-pretty">
          {estimates > 0 ? (
            <>
              Nothing is priced yet. <mark className="highlight px-1">Highlighted</mark> values are our
              estimates, so check those first.
            </>
          ) : (
            "Nothing is priced yet. Check the details, then price it."
          )}
        </p>
      </div>

      {items.map(({ line, guessed, note }, index) => {
        const open = editing.has(line.id);
        const title = line.label || TASK_LABELS[line.taskType];
        const is = (field: GuessableField) => guessed.includes(field);
        return (
          <article key={line.id} aria-labelledby={`${id}-${line.id}`} className={`${cardClass} p-4 sm:p-5`}>
            <div className="flex items-center gap-3">
              <ModelTile model={getModel(line.modelId)} size="sm" />
              <h3 id={`${id}-${line.id}`} className="min-w-0 flex-1 truncate font-semibold">
                {title}
              </h3>
              <button
                type="button"
                onClick={() => toggle(line.id)}
                aria-expanded={open}
                aria-label={open ? `Close ${title}` : `Edit ${title}`}
                className={`${quietButton} -my-1 -mr-2 shrink-0`}
              >
                {open ? "Done" : "Edit"}
              </button>
            </div>

            {note && <p className="mt-2 rounded-lg bg-notice px-3 py-2 text-sm text-notice-foreground">{note}</p>}

            {/* Kept mounted while closed, so a half-typed number isn't lost. */}
            <div hidden={!open} className="mt-4">
              <LineFields
                line={line}
                guessed={guessed}
                onChange={(next) => update(index, next)}
                onFieldValidity={(field, ok) => invalid.setValidity(line.id, field, ok)}
              />
            </div>
            {!open && (
              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                <Fact label="Model" estimated={is("modelId")}>{getModel(line.modelId).name}</Fact>
                <Fact label="What it does">{TASK_LABELS[line.taskType]}</Fact>
                <Fact label="Answers must be" estimated={is("quality")}>
                  {QUALITY_OPTIONS.find((q) => q.value === line.quality)?.label}
                </Fact>
                <Fact label="Requests a month" estimated={is("requestsPerMonth")}>{formatCount(line.requestsPerMonth)}</Fact>
                <Fact label="Input tokens each" estimated={is("inputTokens")}>{formatCount(line.inputTokens)}</Fact>
                <Fact label="Output tokens each" estimated={is("outputTokens")}>{formatCount(line.outputTokens)}</Fact>
                <Fact label="Input that repeats" estimated={is("cachedPrefixShare")}>{formatPercent(line.cachedPrefixShare)}%</Fact>
                <Fact label="Can wait 24 hours" estimated={is("deferrableShare")}>{formatPercent(line.deferrableShare)}%</Fact>
                <Fact label="Easy requests" estimated={is("easyShare")}>
                  {formatPercent(line.easyShare ?? DEFAULT_EASY_SHARE[line.taskType])}%
                </Fact>
              </dl>
            )}
          </article>
        );
      })}

      {draft.unparsed && <p className="text-sm text-muted-foreground">We left this out: {draft.unparsed}</p>}
      {invalid.count > 0 && (
        <p role="status" className="text-sm font-medium text-destructive">
          Fix the numbers marked in red first.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => confirm("replace")} disabled={invalid.count > 0} className={primaryButton}>
          {replaceOnly ? "Looks right, price it" : "Replace my workload"}
        </button>
        {!replaceOnly && (
          <button
            type="button"
            onClick={() => confirm("add")}
            disabled={invalid.count > 0 || !fits}
            title={fits ? undefined : "Your workload has no room for these lines."}
            className={secondaryButton}
          >
            Add to my workload
          </button>
        )}
        <button type="button" onClick={onDiscard} className={quietButton}>
          Discard
        </button>
      </div>
    </section>
  );
}
