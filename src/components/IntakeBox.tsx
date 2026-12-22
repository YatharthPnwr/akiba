"use client";

import { useId, useRef, useState } from "react";
import { currentMonthlyCost } from "@/lib/engine/cost";
import { formatUsd } from "@/lib/format";
import type { IntakeFailure } from "@/lib/intake/extract";
import { MAX_DESCRIPTION_CHARS } from "@/lib/intake/prompt";
import type { DraftLine, GuessableField, IntakeDraft } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";
import { formatCount } from "@/lib/workload/fields";
import { TASK_LABELS } from "@/lib/workload/lines";

export const GUESS_LABELS: Record<GuessableField, string> = {
  modelId: "model",
  requestsPerMonth: "requests",
  inputTokens: "input tokens",
  outputTokens: "output tokens",
  quality: "quality bar",
  cachedPrefixShare: "repeated prefix",
  deferrableShare: "requests that can wait",
  easyShare: "easy requests",
};

const EXAMPLES = [
  {
    label: "Support bot",
    text: "Our support chatbot runs on Claude Sonnet, about 2,000 conversations a day with 4 messages each. Long system prompt. Most questions are password resets and order status.",
  },
  {
    label: "Nightly summaries",
    text: "Every night we summarise around 5,000 sales calls with GPT-4o. Each transcript is about 6 pages and the summary is a short paragraph. Nobody reads them before morning.",
  },
  {
    label: "Two features",
    text: "We tag 300k support tickets a month into 12 categories with GPT-4o mini, plus a coding assistant for our 40 engineers on Claude Opus that gets maybe 150 requests per engineer a day.",
  },
] as const;

const MESSAGES: Record<IntakeFailure | "offline", string> = {
  disabled: "Describing your usage in words is switched off right now. The form below works the same.",
  empty: "Tell us a little more: which model, what it does and roughly how often it runs.",
  too_long: `Keep it under ${MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters, or describe one feature at a time.`,
  rate_limited: "You've tried a few times this hour. Give it a little while, or use the form below.",
  busy: "We've hit today's free limit for reading descriptions. The form below works the same.",
  timeout: "That took too long. Try again, or fill in the form below.",
  invalid_output: "We couldn't turn that into a workload. Try rephrasing, or fill in the form below.",
  no_workload: "That doesn't sound like an LLM workload. Mention the model, what it does and how often it runs.",
  upstream: "Something went wrong on our side. Try again, or fill in the form below.",
  offline: "We couldn't reach the server. Check your connection and try again.",
};

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "draft"; draft: IntakeDraft }
  | { kind: "error"; error: IntakeFailure | "offline" };

interface IntakeBoxProps {
  /** Replace the workload with these lines, or add them to it. */
  onApply: (lines: DraftLine[], mode: "replace" | "add") => void;
  /** The workload is still the example, so "replace" is the only sensible choice. */
  replaceOnly: boolean;
  /** How many more lines fit in the workload. */
  room: number;
}

/** "Describe it in words": one text box, then a review of what we understood. */
export function IntakeBox({ onApply, replaceOnly, room }: IntakeBoxProps) {
  const id = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const loading = phase.kind === "loading";
  const over = text.length > MAX_DESCRIPTION_CHARS;

  async function submit() {
    if (loading) return;
    if (text.trim().length < 10) return setPhase({ kind: "error", error: "empty" });
    if (over) return setPhase({ kind: "error", error: "too_long" });
    setPhase({ kind: "loading" });
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const body = (await res.json().catch(() => ({}))) as Partial<IntakeDraft> & { error?: IntakeFailure };
      if (res.ok && body.lines) setPhase({ kind: "draft", draft: body as IntakeDraft });
      else setPhase({ kind: "error", error: body.error && body.error in MESSAGES ? body.error : "upstream" });
    } catch {
      setPhase({ kind: "error", error: "offline" });
    }
  }

  function apply(mode: "replace" | "add") {
    if (phase.kind !== "draft") return;
    onApply(phase.draft.lines, mode);
    setPhase({ kind: "idle" });
    setText("");
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="relative flex flex-col gap-3">
      <h2 id={`${id}-heading`} className="sr-only">
        Describe your LLM usage
      </h2>

      {/* Soft glow behind the composer. Decorative only. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-x-4 -top-10 sm:-inset-x-10 bottom-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_35%,color-mix(in_oklab,var(--saving)_14%,transparent),transparent)]"
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.12)] transition-[border-color,box-shadow] duration-200 focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15"
      >
        <label htmlFor={`${id}-text`} className="sr-only">
          Describe how your product uses LLMs
        </label>
        <textarea
          ref={textRef}
          id={`${id}-text`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void submit();
            }
          }}
          rows={3}
          placeholder="We run a support bot on GPT-4o, about 3,000 chats a day…"
          aria-describedby={`${id}-hint`}
          aria-invalid={over || undefined}
          className="block max-h-72 min-h-28 w-full resize-none bg-transparent px-5 pt-4 pb-2 text-base leading-relaxed [field-sizing:content] placeholder:text-muted-foreground focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3 px-3 pb-3 pl-5">
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {text.length > MAX_DESCRIPTION_CHARS * 0.8 ? (
              <span className={over ? "text-destructive" : undefined}>
                {text.length.toLocaleString("en-US")} / {MAX_DESCRIPTION_CHARS.toLocaleString("en-US")}
              </span>
            ) : (
              <>
                Model, what it does, how often.{" "}
                <span className="hidden sm:inline">
                  <kbd className="font-sans">Ctrl</kbd> + <kbd className="font-sans">Enter</kbd> to send.
                </span>
              </>
            )}
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-[opacity,transform] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card active:scale-[0.97] disabled:opacity-70"
          >
            {loading ? (
              <>
                <span aria-hidden className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
                Reading…
              </>
            ) : (
              <>
                Estimate
                <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            )}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="contents">
        {phase.kind === "error" && (
          <p role="alert" className="rounded-xl bg-notice px-4 py-3 text-sm text-notice-foreground">
            {MESSAGES[phase.error]}
          </p>
        )}
        {phase.kind === "draft" && (
          <DraftCard
            draft={phase.draft}
            replaceOnly={replaceOnly}
            room={room}
            onApply={apply}
            onDismiss={() => {
              setPhase({ kind: "idle" });
              textRef.current?.focus();
            }}
          />
        )}
      </div>

      {(phase.kind === "idle" || phase.kind === "error") && text === "" && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Try</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setText(ex.text);
                setPhase({ kind: "idle" });
                textRef.current?.focus();
              }}
              className="inline-flex h-9 items-center rounded-full border border-border bg-background px-3.5 text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ex.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function DraftCard({
  draft,
  replaceOnly,
  room,
  onApply,
  onDismiss,
}: {
  draft: IntakeDraft;
  replaceOnly: boolean;
  room: number;
  onApply: (mode: "replace" | "add") => void;
  onDismiss: () => void;
}) {
  const id = useId();
  const n = draft.lines.length;
  const fits = n <= room;

  return (
    <div
      role="region"
      aria-labelledby={`${id}-title`}
      className="rounded-2xl border border-border bg-card p-4 motion-safe:animate-[rise_240ms_cubic-bezier(0.2,0.8,0.2,1)] sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id={`${id}-title`} className="text-sm font-medium">
          Here&apos;s what we understood
        </h3>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Discard and edit the description"
          className="-mr-2 inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <ul className="mt-1 divide-y divide-border">
        {draft.lines.map(({ line, guessed, note }) => {
          const model = getModel(line.modelId);
          return (
            <li key={line.id} className="flex flex-col gap-1 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{line.label ?? TASK_LABELS[line.taskType]}</span>
                <span className="text-sm tabular-nums text-muted-foreground">
                  <span className="font-medium text-foreground">{formatUsd(currentMonthlyCost(line, model))}</span>/mo
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {model.name} · {formatCount(line.requestsPerMonth)} requests a month · {TASK_LABELS[line.taskType]}
              </p>
              {guessed.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="mr-1.5 inline-block size-1.5 translate-y-[-1px] rounded-full bg-notice-foreground/70" aria-hidden />
                  We estimated the {joinWords(guessed.map((f) => GUESS_LABELS[f]))}. You can adjust {guessed.length === 1 ? "it" : "them"} later.
                </p>
              )}
              {note && <p className="text-xs text-notice-foreground">{note}</p>}
            </li>
          );
        })}
      </ul>

      {draft.unparsed && <p className="mt-1 text-xs text-muted-foreground">Not used: {draft.unparsed}</p>}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {!replaceOnly && (
          <button
            type="button"
            onClick={() => onApply("add")}
            disabled={!fits}
            title={fits ? undefined : "Your workload has no room for these lines."}
            className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          >
            Add to my workload
          </button>
        )}
        <button
          type="button"
          onClick={() => onApply("replace")}
          className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          {replaceOnly ? (n === 1 ? "Use this" : "Use these") : "Replace my workload"}
        </button>
      </div>
    </div>
  );
}

/** "a, b and c" */
function joinWords(words: string[]): string {
  return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}
