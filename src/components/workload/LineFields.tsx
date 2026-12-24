"use client";

import { useId } from "react";
import { DEFAULT_EASY_SHARE } from "@/lib/engine/levers";
import { LIMITS } from "@/lib/engine/schema";
import { TASK_TYPES, type WorkloadLine } from "@/lib/engine/types";
import type { GuessableField } from "@/lib/intake/schema";
import { CATALOG, PROVIDER_NAMES, type ProviderId } from "@/lib/pricing/catalog";
import {
  formatCount,
  formatPercent,
  parseCount,
  parseOptionalPercent,
  parsePercent,
} from "@/lib/workload/fields";
import { QUALITY_OPTIONS, TASK_LABELS } from "@/lib/workload/lines";
import { NumberField } from "../NumberField";
import { checkboxClass, inputClass } from "../ui";
import { EstimateTag } from "./EstimateTag";

const PROVIDERS = [...new Set(CATALOG.map((m) => m.provider))] as ProviderId[];

/** Fields tucked away under "Caching, batching and routing". */
const FINE_TUNE_FIELDS: readonly GuessableField[] = ["cachedPrefixShare", "deferrableShare", "easyShare"];

interface LineFieldsProps {
  line: WorkloadLine;
  onChange: (line: WorkloadLine) => void;
  /** A number field's text became valid or invalid. */
  onFieldValidity: (field: keyof WorkloadLine, valid: boolean) => void;
  /** Fields the plain-English intake estimated and the user hasn't edited yet. */
  guessed?: readonly GuessableField[];
}

/** Every input for one workload line. Used by the editor and by the review step after the intake. */
export function LineFields({ line, onChange, onFieldValidity, guessed = [] }: LineFieldsProps) {
  const id = useId();
  const set = <K extends keyof WorkloadLine>(key: K, value: WorkloadLine[K]) => onChange({ ...line, [key]: value });
  const isGuess = (field: GuessableField) => guessed.includes(field);

  const defaultEasy = formatPercent(DEFAULT_EASY_SHARE[line.taskType]);
  const easyText = line.easyShare === undefined ? `${defaultEasy}% (our estimate)` : `${formatPercent(line.easyShare)}%`;
  const fineTuneSummary = [
    `Repeats ${formatPercent(line.cachedPrefixShare)}%`,
    `Can wait ${formatPercent(line.deferrableShare)}%`,
    `Easy ${easyText}`,
  ].join(" · ");

  return (
    <div className="grid gap-5 sm:grid-cols-2">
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
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-model`} className="flex items-center gap-2 text-sm font-medium">
          Model you use today {isGuess("modelId") && <EstimateTag />}
        </label>
        <select id={`${id}-model`} value={line.modelId} onChange={(e) => set("modelId", e.target.value)} className={inputClass}>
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

      <div className="grid gap-5 sm:col-span-2 sm:grid-cols-3">
        <NumberField
          label="Requests a month"
          estimated={isGuess("requestsPerMonth")}
          value={line.requestsPerMonth}
          parse={(t) => parseCount(t, 0, LIMITS.requestsPerMonth)}
          format={formatCount}
          onChange={(v) => set("requestsPerMonth", v)}
          onValidityChange={(ok) => onFieldValidity("requestsPerMonth", ok)}
          inputMode="numeric"
        />
        <NumberField
          label="Input tokens"
          hint="Average per request, with the system prompt and context."
          estimated={isGuess("inputTokens")}
          value={line.inputTokens}
          parse={(t) => parseCount(t, 1, LIMITS.inputTokens)}
          format={formatCount}
          onChange={(v) => set("inputTokens", v)}
          onValidityChange={(ok) => onFieldValidity("inputTokens", ok)}
          inputMode="numeric"
        />
        <NumberField
          label="Output tokens"
          hint="Average length of the answer. 100 words is about 130 tokens."
          estimated={isGuess("outputTokens")}
          value={line.outputTokens}
          parse={(t) => parseCount(t, 1, LIMITS.outputTokens)}
          format={formatCount}
          onChange={(v) => set("outputTokens", v)}
          onValidityChange={(ok) => onFieldValidity("outputTokens", ok)}
          inputMode="numeric"
        />
      </div>

      <fieldset className="sm:col-span-2">
        <legend className="mb-2 flex items-center gap-2 text-sm font-medium">
          How good must the answers be? {isGuess("quality") && <EstimateTag />}
        </legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {QUALITY_OPTIONS.map((q) => (
            <label
              key={q.value}
              className="flex cursor-pointer gap-2.5 rounded-lg border border-border bg-field p-3 transition-colors hover:border-foreground/30 has-[:checked]:border-foreground has-[:checked]:bg-card has-[:checked]:ring-1 has-[:checked]:ring-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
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
        // Open it when something inside was estimated, so the user sees it.
        open={guessed.some((f) => FINE_TUNE_FIELDS.includes(f)) || undefined}
        className="group rounded-lg border border-border sm:col-span-2"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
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
        <div className="grid gap-5 px-4 pt-3 pb-4">
          <div className="grid gap-5 sm:grid-cols-3">
            <NumberField
              label="Repeats every time"
              hint="Share of the input that never changes, like the system prompt. Drives caching."
              estimated={isGuess("cachedPrefixShare")}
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
              hint="Share of requests nobody is waiting on. Drives batch pricing."
              estimated={isGuess("deferrableShare")}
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
              hint={`Share a small model could handle. Blank uses our ${defaultEasy}% estimate for this task.`}
              estimated={isGuess("easyShare")}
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
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={line.alreadyCaching}
                onChange={(e) => set("alreadyCaching", e.target.checked)}
                className={checkboxClass}
              />
              We already use prompt caching
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={line.alreadyBatching}
                onChange={(e) => set("alreadyBatching", e.target.checked)}
                className={checkboxClass}
              />
              We already send what can wait through a batch API
            </label>
          </fieldset>
        </div>
      </details>
    </div>
  );
}
