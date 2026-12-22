"use client";

import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { runEngine } from "@/lib/engine";
import { currentMonthlyCost } from "@/lib/engine/cost";
import { LIMITS } from "@/lib/engine/schema";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { newLine } from "@/lib/workload/lines";
import {
  browserStorage,
  loadWorkload,
  saveWorkload,
  type LoadStatus,
} from "@/lib/workload/storage";
import type { DraftLine, GuessableField } from "@/lib/intake/schema";
import { badgeData } from "@/lib/results/badge";
import { SavingsBadge } from "./badge/SavingsBadge";
import { IntakeBox } from "./IntakeBox";
import { LEAD_ANCHOR, LeadForm } from "./LeadForm";
import { LineEditor } from "./LineEditor";
import { ShareReport } from "./ShareReport";
import { Results } from "./results/Results";

/** A unique line id. Only called from event handlers, never during render. */
function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `line-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function focusLine(id: string) {
  requestAnimationFrame(() => document.getElementById(`line-${id}-label`)?.focus());
}

/**
 * The editable workload. Lines live in this browser's localStorage only, so
 * the component renders in the browser and never on the server.
 */
export function WorkloadForm() {
  use(browser("The workload is read from this browser's localStorage."));

  const [initial] = useState(() => loadWorkload(browserStorage()));
  const [lines, setLines] = useState<WorkloadLine[]>(initial.lines);
  const [status, setStatus] = useState<LoadStatus>(initial.status);
  const [saved, setSaved] = useState(true);
  /** "lineId.field" for every number field whose text is not valid right now. */
  const [invalid, setInvalid] = useState<ReadonlySet<string>>(() => new Set());
  /** Per line, the fields the intake estimated. Cleared field by field as the user edits them. */
  const [guessed, setGuessed] = useState<Readonly<Record<string, readonly GuessableField[]>>>({});

  function setFieldValidity(lineId: string, field: string, valid: boolean) {
    setInvalid((prev) => {
      const next = new Set(prev);
      if (valid) next.delete(`${lineId}.${field}`);
      else next.add(`${lineId}.${field}`);
      return next;
    });
  }

  function commit(next: WorkloadLine[]) {
    setLines(next);
    setStatus("saved");
    setSaved(saveWorkload(browserStorage(), next));
  }

  function updateLine(index: number, line: WorkloadLine) {
    const before = lines[index];
    commit(lines.map((l, i) => (i === index ? line : l)));
    if (guessed[line.id]) {
      // Once the user touches an estimated field, it is theirs.
      const left = guessed[line.id].filter((f) => before[f] === line[f]);
      setGuessed((prev) => ({ ...prev, [line.id]: left }));
    }
  }

  function applyDraft(drafts: DraftLine[], mode: "replace" | "add") {
    const incoming = drafts.map((d) => d.line);
    const next = mode === "replace" ? incoming : [...lines, ...incoming].slice(0, LIMITS.linesPerWorkload);
    commit(next);
    const marks = Object.fromEntries(drafts.map((d) => [d.line.id, d.guessed]));
    setGuessed((prev) => (mode === "replace" ? marks : { ...prev, ...marks }));
    if (mode === "replace") setInvalid(new Set());
    requestAnimationFrame(() => {
      const target = document.getElementById(`line-${incoming[0]?.id}-label`);
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.closest("section")?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
      target?.focus({ preventScroll: true });
    });
  }

  function addLine() {
    const line = newLine(makeId());
    commit([...lines, line]);
    focusLine(line.id);
  }

  function duplicateLine(index: number) {
    const source = lines[index];
    const copy: WorkloadLine = {
      ...source,
      id: makeId(),
      label: source.label
        ? `${source.label} (copy)`.slice(0, LIMITS.labelLength)
        : undefined,
    };
    commit([...lines.slice(0, index + 1), copy, ...lines.slice(index + 1)]);
    focusLine(copy.id);
  }

  function removeLine(index: number) {
    const removed = lines[index].id;
    commit(lines.filter((_, i) => i !== index));
    setInvalid((prev) => new Set([...prev].filter((key) => !key.startsWith(`${removed}.`))));
    requestAnimationFrame(() => document.getElementById("add-line")?.focus());
  }

  const result = useMemo(() => runEngine(lines), [lines]);
  const [issuedOn] = useState(() => new Date());
  const badge = useMemo(() => badgeData(result, lines, issuedOn), [result, lines, issuedOn]);
  const badgeLabel = badge.efficient
    ? `Akiba cost pass: already efficient, ${badge.today} today.`
    : `Akiba cost pass: ${badge.headline} saved a year. Today ${badge.today}, optimised ${badge.optimised}.`;
  const full = lines.length >= LIMITS.linesPerWorkload;
  const total = lines.reduce((sum, l) => sum + currentMonthlyCost(l, getModel(l.modelId)), 0);

  return (
    <>
    <IntakeBox
      onApply={applyDraft}
      replaceOnly={status === "starter"}
      room={LIMITS.linesPerWorkload - lines.length}
    />

    <section aria-labelledby="workload-heading" className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="workload-heading" className="text-xl font-semibold">
          Your workload
        </h2>
        <p className="text-sm text-muted-foreground">
          {status === "starter"
            ? "An example to start from. Describe your own usage above, or edit it here."
            : "One card per feature that calls an LLM. Every change updates your results."}
        </p>
      </div>
      {status === "reset" && (
        <p role="status" className="rounded-md bg-notice px-4 py-3 text-sm text-notice-foreground">
          Your saved workload couldn&apos;t be read (it may be from an older version), so we
          started a fresh one.
        </p>
      )}

      {lines.map((line, index) => (
        <LineEditor
          key={line.id}
          line={line}
          index={index}
          onChange={(next) => updateLine(index, next)}
          onFieldValidity={(field, valid) => setFieldValidity(line.id, field, valid)}
          onDuplicate={() => duplicateLine(index)}
          onRemove={() => removeLine(index)}
          guessed={guessed[line.id]}
          canDuplicate={!full}
          canRemove={lines.length > 1}
        />
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <button
            id="add-line"
            type="button"
            onClick={addLine}
            disabled={full}
            className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          >
            Add a line
          </button>
          {full && (
            <p className="mt-1 text-xs text-muted-foreground">
              {LIMITS.linesPerWorkload} lines is the maximum.
            </p>
          )}
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {invalid.size > 0 ? (
            "Some numbers aren't valid yet, so the total is on hold."
          ) : (
            <>
              Total today:{" "}
              <span className="font-semibold tabular-nums text-foreground">{formatUsd(total)}</span>{" "}
              a month
            </>
          )}
        </p>
      </div>

      <p className="text-xs text-muted-foreground" role="status">
        {saved
          ? "Saved in this browser only. Nothing is sent anywhere until you choose to share."
          : "This browser won't let us save, so your changes last until you close the tab."}
      </p>
    </section>

    <section aria-labelledby="results-heading" className="flex flex-col gap-4">
      <h2 id="results-heading" className="text-xl font-semibold">
        Your results
      </h2>
      {invalid.size > 0 ? (
        <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
          Fix the numbers marked above and your results will update.
        </p>
      ) : (
        <>
          <Results
            lines={lines}
            result={result}
            badge={<SavingsBadge data={badge} label={badgeLabel} />}
            actions={<ShareReport lines={lines} headline={badge.headline} />}
            ctaHref={`#${LEAD_ANCHOR}`}
          />
          <LeadForm lines={lines} flag={result.flag} />
        </>
      )}
    </section>
    </>
  );
}

/** Same footprint as one line card, shown while the form loads in the browser. */
export function WorkloadFormSkeleton() {
  return (
    <>
    <div aria-hidden className="flex flex-col gap-3">
      <div className="h-[9.5rem] rounded-2xl border border-border bg-card" />
      <div className="h-9" />
    </div>
    <section aria-labelledby="workload-heading" className="flex flex-col gap-4">
      <h2 id="workload-heading" className="text-xl font-semibold">
        Your workload
      </h2>
      <p className="sr-only">Loading your workload…</p>
      {/* Heights roughly match a filled line card, so nothing jumps when it loads. */}
      <div aria-hidden className="h-[34rem] rounded-xl border border-border bg-card motion-safe:animate-pulse sm:h-[30rem]" />
      <div aria-hidden className="h-10 w-32 rounded-md bg-muted" />
    </section>
    </>
  );
}
