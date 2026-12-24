"use client";

import { Suspense, use, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { browser } from "react-dom";
import { runEngine, type EngineResult } from "@/lib/engine";
import { LIMITS } from "@/lib/engine/schema";
import type { WorkloadLine } from "@/lib/engine/types";
import type { IntakeDraft } from "@/lib/intake/schema";
import { badgeData, badgeLabel } from "@/lib/results/badge";
import { workloadStore } from "@/lib/workload/store";
import { SavingsBadge } from "./badge/SavingsBadge";
import { IntakeBox } from "./IntakeBox";
import { LEAD_ANCHOR, LeadForm } from "./LeadForm";
import { Receipt } from "./Receipt";
import { Results } from "./results/Results";
import { ShareReport } from "./ShareReport";
import { sectionHeading } from "./ui";
import { ReviewDraft, REVIEW_HEADING_ID } from "./workload/ReviewDraft";
import { useInvalidFields } from "./workload/useInvalidFields";
import { focusLine, WORKLOAD_ANCHOR, WorkloadEditor } from "./workload/WorkloadEditor";

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * The whole tool: describe, review, price, edit, share. The server renders it
 * with the example workload; saved lines from this browser replace it on load.
 */
export function Calculator({ intro }: { intro: ReactNode }) {
  const workload = useSyncExternalStore(
    workloadStore.subscribe,
    workloadStore.getSnapshot,
    workloadStore.getServerSnapshot,
  );
  const { lines, status } = workload;
  const [draft, setDraft] = useState<IntakeDraft | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  /** Changes when a new workload is priced, so the receipt prints again. */
  const [printRun, setPrintRun] = useState(0);
  const invalid = useInvalidFields();
  const receiptRef = useRef<HTMLDivElement>(null);
  const result = useMemo(() => runEngine(lines), [lines]);
  const example = status === "starter";

  function review(next: IntakeDraft) {
    setDraft(next);
    requestAnimationFrame(() => {
      const heading = document.getElementById(REVIEW_HEADING_ID);
      heading?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      heading?.focus({ preventScroll: true });
    });
  }

  function price(incoming: WorkloadLine[], mode: "replace" | "add") {
    const next = mode === "replace" ? incoming : [...lines, ...incoming].slice(0, LIMITS.linesPerWorkload);
    workloadStore.set(next);
    if (mode === "replace") invalid.reset();
    setDraft(null);
    setOpenId(null);
    setPrintRun((n) => n + 1);
    requestAnimationFrame(() => {
      receiptRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" });
      receiptRef.current?.focus({ preventScroll: true });
    });
  }

  function editByHand() {
    setDraft(null);
    setOpenId(lines[0].id);
    focusLine(lines[0].id);
    requestAnimationFrame(() =>
      document.getElementById(WORKLOAD_ANCHOR)?.scrollIntoView({ behavior: scrollBehavior(), block: "start" }),
    );
  }

  return (
    <>
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-x-16 gap-y-14 px-4 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:pt-14">
        <div className="flex flex-col gap-8">
          {intro}
          <IntakeBox onDraft={review} onManual={editByHand} />
        </div>

        <div className="lg:row-span-2">
          <div
            ref={receiptRef}
            tabIndex={-1}
            role="region"
            aria-label={example ? "Example receipt" : "Your receipt"}
            className="mx-auto w-full max-w-sm scroll-mt-6 focus:outline-none lg:sticky lg:top-6"
          >
            <Receipt
              key={printRun}
              lines={lines}
              result={result}
              title={example ? "Example bill" : undefined}
              onHold={invalid.count > 0}
            />
          </div>
        </div>

        {draft ? (
          <ReviewDraft
            // A new description starts a new review.
            key={draft.lines[0]?.line.id}
            draft={draft}
            replaceOnly={example}
            room={LIMITS.linesPerWorkload - lines.length}
            onConfirm={price}
            onDiscard={() => setDraft(null)}
          />
        ) : (
          <WorkloadEditor
            workload={workload}
            onChange={(next) => workloadStore.set(next)}
            openId={openId}
            onOpen={setOpenId}
            invalid={invalid}
          />
        )}
      </div>

      {!draft && (
        <section aria-labelledby="results-heading" className="mx-auto mt-24 w-full max-w-6xl px-4 sm:px-6">
          <h2 id="results-heading" className={sectionHeading}>
            {example ? "What we'd change in this example" : "What we'd change"}
          </h2>
          {invalid.count > 0 ? (
            <p className="mt-6 rounded-xl bg-notice px-4 py-3 text-sm text-notice-foreground">
              Fix the numbers marked in red above and your results will update.
            </p>
          ) : (
            <div className="mt-8 flex flex-col gap-20">
              <Results lines={lines} result={result} ctaHref={`#${LEAD_ANCHOR}`} />
              <div className="grid grid-cols-1 items-center gap-x-16 gap-y-10 lg:grid-cols-2">
                <Suspense fallback={<div className="h-[33rem] sm:h-[38rem]" />}>
                  <LiveBadge lines={lines} result={result} />
                </Suspense>
                <div className="flex flex-col gap-10">
                  <ShareReport lines={lines} result={result} />
                  <LeadForm lines={lines} flag={result.flag} />
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}

/** The savings pass for the current workload. Browser only: it needs WebGL and today's date. */
function LiveBadge({ lines, result }: { lines: readonly WorkloadLine[]; result: EngineResult }) {
  use(browser("The pass shows today's date and draws with the browser's fonts."));
  const [issuedOn] = useState(() => new Date());
  const data = useMemo(() => badgeData(result, lines, issuedOn), [result, lines, issuedOn]);
  return <SavingsBadge data={data} label={badgeLabel(data)} />;
}
