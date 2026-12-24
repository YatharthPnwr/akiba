"use client";

import { useId, useRef, useState } from "react";
import { HERO } from "@/lib/copy";
import type { IntakeFailure } from "@/lib/intake/extract";
import { MAX_DESCRIPTION_CHARS } from "@/lib/intake/prompt";
import type { IntakeDraft } from "@/lib/intake/schema";
import { focusRing, primaryButton } from "./ui";

const EXAMPLES = [
  {
    label: "A support bot",
    icon: "M3 4.5h10a1 1 0 011 1v5a1 1 0 01-1 1H8l-3 2.5v-2.5H3a1 1 0 01-1-1v-5a1 1 0 011-1z",
    text: "Our support chatbot runs on Claude Sonnet, about 2,000 conversations a day with 4 messages each. Long system prompt. Most questions are password resets and order status.",
  },
  {
    label: "Nightly summaries",
    icon: "M13.3 9.7A5.8 5.8 0 116.3 2.7a4.6 4.6 0 007 7z",
    text: "Every night we summarise around 5,000 sales calls with GPT-4o. Each transcript is about 6 pages and the summary is a short paragraph. Nobody reads them before morning.",
  },
  {
    label: "Two features at once",
    icon: "M2.5 2.5h7v7h-7zM6.5 12v1.5h7v-7H12",
    text: "We tag 300k support tickets a month into 12 categories with GPT-4o mini, plus a coding assistant for our 40 engineers on Claude Opus that gets maybe 150 requests per engineer a day.",
  },
] as const;

const MESSAGES: Record<IntakeFailure | "offline", string> = {
  disabled: "Reading descriptions is switched off right now. Fill in the form yourself and you'll get the same result.",
  empty: "Tell us a little more: which model, what it does and roughly how often it runs.",
  too_long: `Keep it under ${MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters, or describe one feature at a time.`,
  rate_limited: "You've sent several descriptions this hour. Wait a little, or fill in the form yourself.",
  daily_cap: "We've hit today's limit for reading descriptions. Fill in the form yourself and you'll get the same result.",
  busy: "A lot of people are using this right now. Try again in a minute, or fill in the form yourself.",
  timeout: "That took too long. Try again, or fill in the form yourself.",
  invalid_output: "We couldn't turn that into a workload. Try wording it differently, or fill in the form yourself.",
  no_workload: "That doesn't sound like an LLM workload. Mention the model, what it does and how often it runs.",
  upstream: "Something went wrong on our side. Try again, or fill in the form yourself.",
  offline: "We couldn't reach the server. Check your connection and try again.",
};

type Phase = { kind: "idle" } | { kind: "loading" } | { kind: "error"; error: IntakeFailure | "offline" };

interface IntakeBoxProps {
  /** The description was understood; the visitor reviews the draft next. */
  onDraft: (draft: IntakeDraft) => void;
  /** Skip the description and go to the form. */
  onManual: () => void;
}

/** "Describe it in words": one text box that turns a description into a draft workload. */
export function IntakeBox({ onDraft, onManual }: IntakeBoxProps) {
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
      if (res.ok && body.lines) {
        setPhase({ kind: "idle" });
        onDraft(body as IntakeDraft);
      } else {
        setPhase({ kind: "error", error: body.error && body.error in MESSAGES ? body.error : "upstream" });
      }
    } catch {
      setPhase({ kind: "error", error: "offline" });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        aria-busy={loading}
        className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(20_23_31/0.05),0_14px_34px_-18px_rgb(20_23_31/0.28)] transition-[border-color,box-shadow] duration-150 focus-within:border-foreground/50"
      >
        <label htmlFor={`${id}-text`} className="block px-4 pt-4 text-sm font-semibold sm:px-5">
          What do you run on AI models?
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
          // Model names like "GPT-4o" would all be underlined in red.
          spellCheck={false}
          placeholder="A support bot on GPT-4o, about 3,000 chats a day, with a long system prompt…"
          aria-describedby={`${id}-hint`}
          aria-invalid={over || undefined}
          className="block max-h-72 min-h-24 w-full resize-none bg-transparent px-4 pt-1.5 pb-2 text-base leading-relaxed [field-sizing:content] placeholder:text-muted-foreground focus:outline-none sm:px-5"
        />
        <div className="flex items-center justify-between gap-3 pr-3 pb-3 pl-4 sm:pl-5">
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {text.length > MAX_DESCRIPTION_CHARS * 0.8 ? (
              <span className={over ? "font-medium text-destructive" : undefined}>
                {text.length.toLocaleString("en-US")} of {MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters
              </span>
            ) : (
              "The model, what it does, how often."
            )}
          </p>
          <button type="submit" disabled={loading} className={`${primaryButton} shrink-0`}>
            {loading && (
              <span aria-hidden className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
            )}
            {loading ? "Reading it…" : HERO.cta}
          </button>
        </div>
      </form>

      {phase.kind === "error" && (
        <p role="alert" className="rounded-xl bg-notice px-4 py-3 text-sm text-notice-foreground">
          {MESSAGES[phase.error]}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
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
            className={`inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-3.5 font-medium transition-colors hover:border-foreground/40 ${focusRing}`}
          >
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="size-4 max-sm:hidden"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={ex.icon} />
            </svg>
            {ex.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onManual}
          className={`inline-flex min-h-10 items-center rounded-md px-1.5 font-medium underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground ${focusRing}`}
        >
          or fill in the form
        </button>
      </div>
    </div>
  );
}
