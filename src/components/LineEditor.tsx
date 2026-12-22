"use client";

import { useId } from "react";
import { currentMonthlyCost } from "@/lib/engine/cost";
import { DEFAULT_EASY_SHARE } from "@/lib/engine/levers";
import { LIMITS } from "@/lib/engine/schema";
import { TASK_TYPES, type WorkloadLine } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";
import { CATALOG, getModel, PROVIDER_NAMES, type ProviderId } from "@/lib/pricing/catalog";
import {
  formatCount,
  formatPercent,
  parseCount,
  parseOptionalPercent,
  parsePercent,
} from "@/lib/workload/fields";
import { QUALITY_OPTIONS, TASK_LABELS } from "@/lib/workload/lines";
import type { GuessableField } from "@/lib/intake/schema";
import { GUESS_LABELS } from "./IntakeBox";
import { NumberField } from "./NumberField";

const PROVIDERS = [...new Set(CATALOG.map((m) => m.provider))] as ProviderId[];

const inputClass =
  "h-10 w-full rounded-md border border-border bg-background px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const buttonClass =
  "inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";

interface LineEditorProps {
  line: WorkloadLine;
  index: number;
  onChange: (line: WorkloadLine) => void;
  /** A number field's text became valid or invalid. */
  onFieldValidity: (field: keyof WorkloadLine, valid: boolean) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  canDuplicate: boolean;
  canRemove: boolean;
  /** Fields the plain-English intake estimated and the user hasn't edited yet. */
  guessed?: readonly GuessableField[];
}

export function LineEditor({
  line,
  index,
  onChange,
  onFieldValidity,
  onDuplicate,
  onRemove,
  canDuplicate,
  canRemove,
  guessed = [],
}: LineEditorProps) {
  const id = useId();
  const set = <K extends keyof WorkloadLine>(key: K, value: WorkloadLine[K]) =>
    onChange({ ...line, [key]: value });

  const title = line.label || `Line ${index + 1}`;
  const monthly = currentMonthlyCost(line, getModel(line.modelId));
  const defaultEasy = formatPercent(DEFAULT_EASY_SHARE[line.taskType]);
  const easyText = line.easyShare === undefined ? `${defaultEasy}% (default)` : `${formatPercent(line.easyShare)}%`;
  const fineTuneSummary = [
    `Prefix ${formatPercent(line.cachedPrefixShare)}%`,
    `Can wait ${formatPercent(line.deferrableShare)}%`,
    `Easy ${easyText}`,
  ].join(" · ");
  // Open the fine-tune panel when something inside it was estimated, so the user sees it.
  const openFineTune = guessed.some((f) => f === "cachedPrefixShare" || f === "deferrableShare" || f === "easyShare");

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-48 flex-1">
          <h3 id={`${id}-title`} className="text-base font-semibold">
            {title}
          </h3>
          <p className="text-sm text-muted-foreground">
            Costs about <span className="font-medium tabular-nums text-foreground">{formatUsd(monthly)}</span> a
            month today
          </p>
          {guessed.length > 0 && (
            <p className="mt-1 text-xs text-notice-foreground">
              Estimated from your description: {guessed.map((f) => GUESS_LABELS[f]).join(", ")}. Check{" "}
              {guessed.length === 1 ? "it" : "them"}.
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            className={buttonClass}
            onClick={onDuplicate}
            disabled={!canDuplicate}
            aria-label={`Duplicate ${title}`}
          >
            Duplicate
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={onRemove}
            disabled={!canRemove}
            aria-label={`Remove ${title}`}
          >
            Remove
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={`line-${line.id}-label`} className="text-sm font-medium">
            Name <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id={`line-${line.id}-label`}
            type="text"
            autoComplete="off"
            maxLength={LIMITS.labelLength}
            value={line.label ?? ""}
            placeholder="Support chatbot"
            onChange={(e) => set("label", e.target.value === "" ? undefined : e.target.value)}
            className={`${inputClass} placeholder:text-muted-foreground`}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-model`} className="text-sm font-medium">
            Model you use today
          </label>
          <select
            id={`${id}-model`}
            value={line.modelId}
            onChange={(e) => set("modelId", e.target.value)}
            className={inputClass}
          >
            {PROVIDERS.map((provider) => (
              <optgroup key={provider} label={PROVIDER_NAMES[provider]}>
                {CATALOG.filter((m) => m.provider === provider).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.legacy ? " (legacy)" : m.preview ? " (preview)" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-task`} className="text-sm font-medium">
            What it does
          </label>
          <select
            id={`${id}-task`}
            value={line.taskType}
            onChange={(e) => set("taskType", e.target.value as WorkloadLine["taskType"])}
            className={inputClass}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
          <NumberField
            label="Requests per month"
            value={line.requestsPerMonth}
            parse={(t) => parseCount(t, 0, LIMITS.requestsPerMonth)}
            format={formatCount}
            onChange={(v) => set("requestsPerMonth", v)}
            onValidityChange={(ok) => onFieldValidity("requestsPerMonth", ok)}
            inputMode="numeric"
          />
          <NumberField
            label="Input tokens per request"
            hint="Average, including system prompt and context."
            value={line.inputTokens}
            parse={(t) => parseCount(t, 1, LIMITS.inputTokens)}
            format={formatCount}
            onChange={(v) => set("inputTokens", v)}
            onValidityChange={(ok) => onFieldValidity("inputTokens", ok)}
            inputMode="numeric"
          />
          <NumberField
            label="Output tokens per request"
            hint="Average length of the model's answer."
            value={line.outputTokens}
            parse={(t) => parseCount(t, 1, LIMITS.outputTokens)}
            format={formatCount}
            onChange={(v) => set("outputTokens", v)}
            onValidityChange={(ok) => onFieldValidity("outputTokens", ok)}
            inputMode="numeric"
          />
        </div>

        <fieldset className="flex flex-col gap-2 sm:col-span-2">
          <legend className="mb-2 text-sm font-medium">How good must the answers be?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {QUALITY_OPTIONS.map((q) => (
              <label
                key={q.value}
                className="flex cursor-pointer gap-2 rounded-md border border-border p-3 has-[:checked]:border-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <input
                  type="radio"
                  name={`${id}-quality`}
                  value={q.value}
                  checked={line.quality === q.value}
                  onChange={() => set("quality", q.value)}
                  className="mt-0.5 accent-current focus-visible:outline-none"
                />
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{q.label}</span>
                  <span className="text-xs text-muted-foreground">{q.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <details
          open={openFineTune || undefined}
          className="group rounded-lg border border-border sm:col-span-2"
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            <span className="flex flex-col">
              Caching, batching and routing
              <span className="text-xs font-normal text-muted-foreground tabular-nums">{fineTuneSummary}</span>
            </span>
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
            >
              <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="grid gap-4 px-3 pt-2 pb-3">
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField
            label="Repeated prompt prefix"
            hint="Share of each request's input that is the same every time (system prompt, examples). Drives caching."
            value={line.cachedPrefixShare}
            parse={parsePercent}
            format={formatPercent}
            onChange={(v) => set("cachedPrefixShare", v)}
            onValidityChange={(ok) => onFieldValidity("cachedPrefixShare", ok)}
            inputMode="decimal"
            suffix="%"
          />
          <NumberField
            label="Can wait 24 hours"
            hint="Share that needs no instant answer (reports, backfills). Drives batch pricing."
            value={line.deferrableShare}
            parse={parsePercent}
            format={formatPercent}
            onChange={(v) => set("deferrableShare", v)}
            onValidityChange={(ok) => onFieldValidity("deferrableShare", ok)}
            inputMode="decimal"
            suffix="%"
          />
          <NumberField
            label="Easy requests"
            hint={`Share simple enough for a small model. Leave blank to use our ${defaultEasy}% estimate for this task.`}
            value={line.easyShare}
            parse={parseOptionalPercent}
            format={formatPercent}
            onChange={(v) => set("easyShare", v)}
            onValidityChange={(ok) => onFieldValidity("easyShare", ok)}
            inputMode="decimal"
            suffix="%"
            placeholder={defaultEasy}
          />
        </div>

        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm font-medium">Already in place</legend>
          <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={line.alreadyCaching}
              onChange={(e) => set("alreadyCaching", e.target.checked)}
              className="size-4 accent-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            We already use prompt caching
          </label>
          <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={line.alreadyBatching}
              onChange={(e) => set("alreadyBatching", e.target.checked)}
              className="size-4 accent-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            We already send deferrable requests through a batch API
          </label>
        </fieldset>
          </div>
        </details>
      </div>
    </section>
  );
}
