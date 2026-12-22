"use client";

import { useId, useState } from "react";
import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";

export const LEAD_ANCHOR = "get-in-touch";

const COPY: Record<EngineResult["flag"], { title: string; body: string; call: boolean; alerts: boolean }> = {
  high: {
    title: "Get these savings set up",
    body: "Meterline sets up routing, caching and committed pricing for teams spending this much. Leave your email and they'll reach out about this report.",
    call: true,
    alerts: false,
  },
  normal: {
    title: "Keep an eye on this bill",
    body: "Prices change every few weeks. Leave your email to hear when a change moves your numbers, or to talk to Meterline about the savings.",
    call: false,
    alerts: true,
  },
  efficient: {
    title: "Tell me when prices drop",
    body: "You're already efficient today. We'll let you know when a price change means a cheaper model fits your workload.",
    call: false,
    alerts: true,
  },
};

type State =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "done"; url: string; email: string; call: boolean }
  | { kind: "error"; message: string };

const inputClass =
  "h-10 w-full rounded-md border border-border bg-background px-3 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const checkClass = "size-4 accent-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Optional lead capture after the results. The wording follows the result. */
export function LeadForm({ lines, flag }: { lines: readonly WorkloadLine[]; flag: EngineResult["flag"] }) {
  const id = useId();
  const copy = COPY[flag];
  const [state, setState] = useState<State>({ kind: "idle" });
  // null = the user hasn't touched it, so follow the result's default.
  const [call, setCall] = useState<boolean | null>(null);
  const [alerts, setAlerts] = useState<boolean | null>(null);
  const wantsCall = call ?? copy.call;
  const wantsAlerts = alerts ?? copy.alerts;

  async function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    setState({ kind: "saving" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          company: String(data.get("company") ?? "").trim() || undefined,
          role: String(data.get("role") ?? "").trim() || undefined,
          wantsCall,
          wantsPriceAlerts: wantsAlerts,
          website: String(data.get("website") ?? "") || undefined,
          lines,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { slug?: string; message?: string };
      if (!res.ok || !body.slug) {
        setState({ kind: "error", message: body.message ?? "We couldn't save your details. Please try again." });
        return;
      }
      setState({ kind: "done", url: `${window.location.origin}/r/${body.slug}`, email, call: wantsCall });
    } catch {
      setState({ kind: "error", message: "No connection. Check your internet and try again." });
    }
  }

  return (
    <section
      id={LEAD_ANCHOR}
      aria-labelledby={`${id}-title`}
      className="relative scroll-mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <h3 id={`${id}-title`} className="text-lg font-semibold">
        {state.kind === "done" ? "You're on the list" : copy.title}
      </h3>

      {state.kind === "done" ? (
        <div role="status" className="mt-2 flex flex-col gap-2 text-sm text-muted-foreground">
          <p>
            {state.call
              ? `Meterline will get in touch at ${state.email} about this report.`
              : `We'll write to ${state.email} when a price change affects this report.`}
          </p>
          <p>
            Your report is saved at{" "}
            <a href={state.url} className="font-medium text-foreground underline underline-offset-4">
              {state.url.replace(/^https?:\/\//, "")}
            </a>
            . Keep the link: we don&apos;t email it yet.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">{copy.body}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(e.currentTarget);
            }}
            className="mt-4 grid gap-4 sm:grid-cols-2"
          >
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor={`${id}-email`} className="text-sm font-medium">
                Work email
              </label>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="you@company.com"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-company`} className="text-sm font-medium">
                Company <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <input id={`${id}-company`} name="company" type="text" maxLength={100} autoComplete="organization" className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-role`} className="text-sm font-medium">
                Role <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <input id={`${id}-role`} name="role" type="text" maxLength={80} autoComplete="organization-title" className={inputClass} />
            </div>

            {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
            <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
              <label>
                Website
                <input name="website" type="text" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <fieldset className="flex flex-col gap-1 sm:col-span-2">
              <legend className="sr-only">What would you like?</legend>
              <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" checked={wantsCall} onChange={(e) => setCall(e.target.checked)} className={checkClass} />
                Have Meterline contact me about these savings
              </label>
              <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" checked={wantsAlerts} onChange={(e) => setAlerts(e.target.checked)} className={checkClass} />
                Tell me when a price change affects this report
              </label>
            </fieldset>

            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Saves your report and shares your email and workload with Meterline. Nothing else.
              </p>
              <button
                type="submit"
                disabled={state.kind === "saving" || (!wantsCall && !wantsAlerts)}
                aria-busy={state.kind === "saving"}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:pointer-events-none disabled:opacity-60"
              >
                {state.kind === "saving" ? "Saving…" : "Send"}
              </button>
            </div>
            {state.kind === "error" && (
              <p role="alert" className="text-sm font-medium text-destructive sm:col-span-2">
                {state.message}
              </p>
            )}
          </form>
        </>
      )}
    </section>
  );
}
