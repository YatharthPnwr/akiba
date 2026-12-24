import type { CSSProperties } from "react";
import { optimiseLine } from "@/lib/engine";
import type { LeverKey } from "@/lib/engine/types";
import { formatUsdWhole } from "@/lib/format";
import { REPO_URL } from "@/lib/copy";
import { getModel } from "@/lib/pricing/catalog";
import { billChange, LEVER_LABELS, planNodes, shortName } from "@/lib/results/present";
import { formatCount } from "@/lib/workload/fields";
import { WALKTHROUGH_LINE } from "@/lib/workload/lines";
import { focusRing, sectionHeading } from "../ui";
import { StepArt } from "./StepArt";

const CAPTIONS: Record<LeverKey, string> = {
  downgrade: "One that's rated good enough for the job.",
  routing: "Simple ones go to a small model.",
  caching: "Repeated instructions cost a fraction.",
  batch: "Work that can wait, usually at half price.",
  commit: "20% off whatever is left.",
};

const linkClass = `rounded-sm font-medium underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground ${focusRing}`;

/**
 * The engine's five steps as drawings over one bill that shrinks from left to
 * right. The numbers come from the real engine, not from this file.
 */
export function HowItWorks() {
  const line = WALKTHROUGH_LINE;
  const result = optimiseLine(line);
  const nodes = planNodes(result);
  const models = {
    today: getModel(line.modelId),
    main: nodes[0].model,
    small: nodes[nodes.length - 1].model,
  };
  const total = result.currentMonthly;
  const steps = [
    {
      key: "today" as const,
      title: "Your bill today",
      caption: `${formatCount(line.requestsPerMonth)} questions about documents, on ${models.today.name}.`,
      after: total,
      saving: 0,
    },
    ...result.steps.map((s) => ({
      key: s.lever,
      // The caption already says 20%.
      title: LEVER_LABELS[s.lever].replace(" (20%)", ""),
      caption: CAPTIONS[s.lever],
      after: s.after,
      saving: s.saving,
    })),
  ];

  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="mx-auto mt-24 w-full max-w-6xl px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div className="flex flex-col gap-2">
          <h2 id="how-heading" className={sectionHeading}>
            Five ways off, one at a time
          </h2>
          <p className="text-muted-foreground">Each step starts from what the last one left, so nothing counts twice.</p>
        </div>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <a href={`${REPO_URL}/blob/main/PRICING_SOURCES.md`} className={linkClass}>
            Every price, with its source
          </a>
          <a href={`${REPO_URL}/blob/main/MODEL_TIERS.md`} className={linkClass}>
            How models are rated
          </a>
        </p>
      </div>

      <ol className="mt-8 grid grid-cols-1 gap-y-5 lg:grid-cols-6 lg:grid-rows-[auto_auto_11rem_auto] lg:gap-x-3 lg:gap-y-0">
        {steps.map(({ key, title, caption, after, saving }) => (
          <li
            key={key}
            style={{ "--left": `${(after / total) * 100}%`, "--cut": `${(saving / total) * 100}%` } as CSSProperties}
            className="grid grid-cols-[8.5rem_minmax(0,1fr)] content-start gap-x-4 lg:row-span-4 lg:grid-cols-1 lg:grid-rows-subgrid"
          >
            <div className="row-span-3 self-start rounded-2xl border border-border bg-card lg:row-span-1">
              <StepArt step={key} models={models} />
            </div>
            <div className="lg:pt-3 lg:pr-1 lg:pb-5">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground text-pretty">{caption}</p>
            </div>
            <div aria-hidden className="mt-2 flex h-4 lg:mt-0 lg:h-full lg:flex-col-reverse">
              <div
                className={`h-full w-(--left) bg-foreground lg:h-(--left) lg:w-full ${
                  saving > 0 ? "rounded-l-[4px] lg:rounded-none" : "rounded-[4px] lg:rounded-b-none"
                }`}
              />
              <div className="h-full w-(--cut) rounded-r-[4px] crossed-out lg:h-(--cut) lg:w-full lg:rounded-t-[4px] lg:rounded-b-none" />
            </div>
            <p className="flex items-baseline gap-2 pt-1 tabular-nums lg:border-t-2 lg:border-foreground lg:pt-2">
              <span className={`font-display text-lg ${key === "commit" ? "highlight px-1.5" : ""}`}>{formatUsdWhole(after)}</span>
              {saving > 0 && <span className="text-sm text-muted-foreground">{billChange(saving)}</span>}
              <span className="sr-only">a month</span>
            </p>
          </li>
        ))}
      </ol>
      <p className="sr-only">
        This example ends on {nodes.map((n) => shortName(n.model)).join(" and ")}, at {formatUsdWhole(result.optimisedMonthly)} a month.
      </p>
    </section>
  );
}
