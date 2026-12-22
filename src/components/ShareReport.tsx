"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/engine/types";

type State =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; url: string; copied: boolean }
  | { kind: "error"; message: string };

/**
 * Saves the workload on the server and shows a link to share. The server
 * recomputes the results, so the link always shows what the engine says.
 */
export function ShareReport({ lines, headline }: { lines: readonly WorkloadLine[]; headline: string }) {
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
      setState({ kind: "error", message: "No connection. Check your internet and try again." });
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

  const buttonClass =
    "inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60";

  if (current.kind === "saved") {
    const text = encodeURIComponent(`My LLM bill could be ${headline} lower a year. Checked with Akiba:`);
    const url = encodeURIComponent(current.url);
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor="share-url" className="text-sm font-medium">
          Your share link
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="share-url"
            readOnly
            value={current.url}
            onFocus={(e) => e.currentTarget.select()}
            className="h-10 min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-sm"
          />
          <button type="button" onClick={() => copy(current.url)} className={`${buttonClass} bg-primary text-primary-foreground hover:opacity-90`}>
            {current.copied ? "Copied" : "Copy link"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://x.com/intent/post?text=${text}&url=${url}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass} border border-border hover:bg-muted`}
          >
            Post on X
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${url}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass} border border-border hover:bg-muted`}
          >
            Share on LinkedIn
          </a>
          <a href={current.url} target="_blank" rel="noopener noreferrer" className={`${buttonClass} hover:bg-muted`}>
            Open report
          </a>
        </div>
        <p role="status" className="sr-only">
          {current.copied ? "Link copied" : "Report saved"}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={current.kind === "saving"}
          aria-busy={current.kind === "saving"}
          className={`${buttonClass} bg-primary text-primary-foreground hover:opacity-90`}
        >
          {current.kind === "saving" ? "Saving…" : "Save & share"}
        </button>
        <p className="text-xs text-muted-foreground">
          Anyone with the link sees your line names and numbers. No email, company or IP is stored.
        </p>
      </div>
      {current.kind === "error" && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {current.message}
        </p>
      )}
    </div>
  );
}
