import { REPO_URL } from "@/lib/copy";
import { LEVER_LABELS } from "@/lib/results/present";
import { LEVER_ORDER } from "@/lib/engine";
import type { LeverKey } from "@/lib/engine/types";
import { sectionHeading } from "../ui";

const EXPLAIN: Record<LeverKey, string> = {
  downgrade:
    "We only suggest models rated high enough for your task and the quality bar you set. If nothing cheaper qualifies, you stay where you are.",
  routing: "The simple share of your requests goes to a small model. The hard ones stay on the good one.",
  caching:
    "Instructions you send with every request cost a fraction when cached. We work out how often your traffic would really hit the cache, because a quiet app mostly misses.",
  batch: "Anything that can wait a day goes through the provider's batch price, which is usually half.",
  commit: "Meterline's 20% off whatever is left, for committing your volume. It always comes last and is never mixed in with the rest.",
};

const linkClass = "font-medium underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground";

/** The engine's five levers, in the order it applies them. */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="mx-auto mt-24 grid w-full max-w-6xl grid-cols-1 gap-x-16 gap-y-8 px-4 sm:px-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-4">
        <h2 id="how-heading" className={sectionHeading}>
          Five ways off, one at a time
        </h2>
        <p className="text-muted-foreground text-pretty">
          Each step is measured on what the one before it left, so no saving is counted twice and
          the lines on the receipt add up to the total.
        </p>
        <p className="text-sm text-muted-foreground">
          Check our work:{" "}
          <a href={`${REPO_URL}/blob/main/PRICING_SOURCES.md`} className={linkClass}>
            every price and its source
          </a>{" "}
          and{" "}
          <a href={`${REPO_URL}/blob/main/MODEL_TIERS.md`} className={linkClass}>
            how models are rated
          </a>
          .
        </p>
      </div>
      <ol className="flex flex-col">
        {LEVER_ORDER.map((lever, i) => (
          <li key={lever} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-border py-5 last:border-b">
            <span aria-hidden className="font-display text-2xl leading-none">
              {i + 1}
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">{LEVER_LABELS[lever]}</h3>
              <p className="max-w-prose text-muted-foreground text-pretty">{EXPLAIN[lever]}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
