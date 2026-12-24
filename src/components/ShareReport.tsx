"use client";

import { useState } from "react";
import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { inputClass, primaryButton, quietButton, secondaryButton, sectionHeading } from "./ui";

type State =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; url: string; copied: boolean }
  | { kind: "error"; message: string };

/**
 * Saves the workload on the server and shows a link to share. The server
 * recomputes the results, so the link always shows what the engine says.
 */
export function ShareReport({ lines, result }: { lines: readonly WorkloadLine[]; result: EngineResult }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  // A changed workload needs a new link.
  const [savedFor, setSavedFor] = useState<readonly WorkloadLine[] | null>(null);
  const current = savedFor === lines ? state : state.kind === "saved" ? { kind: "idle" as const } : state;

  async function save() {
    setState({ kind: "saving" });
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const body = (await res.json().catch(() => ({}))) as { slug?: string; message?: string };
      if (!res.ok || !body.slug) {
        setState({ kind: "error", message: body.message ?? "We couldn't save your report. Please try again." });
        return;
      }
      setSavedFor(lines);
      setState({ kind: "saved", url: `${window.location.origin}/r/${body.slug}`, copied: false });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setState({ kind: "saved", url, copied: true });
    } catch {
      // Clipboard blocked: the link is selectable in the field.
    }
  }

  const post =
    result.flag === "efficient"
      ? "Checked my LLM bill with Akiba. It says I'm already efficient:"
      : `Akiba says my LLM bill could be ${formatUsdWhole(result.totals.annualSavings)} a year lower. Here's the breakdown:`;

  return (
    <section aria-labelledby="share-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 id="share-heading" className={sectionHeading}>
          Show whoever pays the bill
        </h2>
        <p className="text-muted-foreground text-pretty">
          Get a link with the numbers and the plan. Anyone with it can see your line names and usage,
          but no email or company.
        </p>
      </div>

      {current.kind === "saved" ? (
        <div className="flex flex-col gap-3">
          <label htmlFor="share-url" className="sr-only">
            Your report link
          </label>
          <div className="flex gap-2">
            <input
              id="share-url"
              readOnly
              value={current.url}
              onFocus={(e) => e.currentTarget.select()}
              className={`${inputClass} min-w-0 flex-1 text-sm`}
            />
            <button type="button" onClick={() => copy(current.url)} className={`${primaryButton} shrink-0`}>
              {current.copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={current.url} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
              Open report
            </a>
            <a
              href={`https://x.com/intent/post?text=${encodeURIComponent(post)}&url=${encodeURIComponent(current.url)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={quietButton}
            >
              Post on X
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(current.url)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={quietButton}
            >
              Share on LinkedIn
            </a>
          </div>
          <p role="status" className="sr-only">
            {current.copied ? "Link copied" : "Report saved"}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <button
            type="button"
            onClick={save}
            disabled={current.kind === "saving"}
            aria-busy={current.kind === "saving"}
            className={primaryButton}
          >
            {current.kind === "saving" ? "Saving…" : "Save & share"}
          </button>
          {current.kind === "error" && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {current.message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
