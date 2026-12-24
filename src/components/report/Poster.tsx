import Link from "next/link";
import { Suspense } from "react";
import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import type { ModelPrice } from "@/lib/pricing/catalog";
import { HERO } from "@/lib/copy";
import { formatUsdWhole } from "@/lib/format";
import { badgeLabel, type BadgeData } from "@/lib/results/badge";
import { modelsBeforeAndAfter, shortName } from "@/lib/results/present";
import { SavingsBadge } from "../badge/SavingsBadge";
import { ModelTile } from "../model/ModelLogo";
import { primaryButton } from "../ui";
import { ShareButtons } from "./ShareButtons";

/** Stickers never sit quite straight. */
const TILT = ["-rotate-6", "rotate-3", "-rotate-3", "rotate-6"];

function Stickers({ models }: { models: { model: ModelPrice; state: "out" | "plain" | "in" | "keep" }[] }) {
  // One logo gets the whole side; four fit as two rows of two.
  const size = models.length === 1 ? "xl" : models.length === 2 ? "md" : "fork";
  return (
    <div className={`flex flex-wrap justify-center gap-5 ${size === "fork" ? "max-w-52" : ""}`}>
      {models.slice(0, TILT.length).map(({ model, state }, i) => (
        <span key={model.id} className={`flex flex-col items-center gap-2.5 ${TILT[i]}`}>
          <ModelTile model={model} state={state} size={size} />
          <span className={`text-sm font-semibold ${state === "out" ? "line-through decoration-2" : ""}`}>{shortName(model)}</span>
        </span>
      ))}
    </div>
  );
}

interface PosterProps {
  lines: readonly WorkloadLine[];
  result: EngineResult;
  badge: BadgeData;
  slug: string;
}

/**
 * The top of a shared report: the pass on its lanyard, with the models that go
 * on its left and the ones that take over on its right. The card says the same
 * on its own, so phones only show the card.
 */
export function Poster({ lines, result, badge, slug }: PosterProps) {
  const { before, after } = modelsBeforeAndAfter(lines, result);
  const { totals } = result;
  const { efficient } = badge;

  return (
    <div className="flex flex-col items-center">
      {/* Pulled up so the strap hangs from the top of the window, behind the header. */}
      <div className="relative -mt-15 h-[34rem] w-full sm:h-[40rem]">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(closest-side,rgba(255,255,255,0.65),transparent)]" />
        <div
          aria-hidden
          className="absolute inset-x-0 top-24 bottom-6 mx-auto hidden max-w-5xl grid-cols-[1fr_19rem_1fr] items-center px-6 md:grid"
        >
          <div className="flex flex-col items-center gap-6">
            <Stickers
              models={before.map(({ model, gone }) => ({ model, state: efficient ? "keep" : gone ? "out" : "plain" }))}
            />
            <span className={`font-display text-3xl tabular-nums lg:text-4xl ${efficient ? "" : "line-through decoration-[3px]"}`}>
              {formatUsdWhole(totals.currentMonthly)}
            </span>
          </div>
          <span />
          {!efficient && (
            <div className="flex flex-col items-center gap-6">
              <Stickers models={after.map((model) => ({ model, state: "in" }))} />
              <span className="price-tag font-display text-3xl leading-none tabular-nums lg:text-4xl">
                {formatUsdWhole(totals.optimisedMonthly)}
              </span>
            </div>
          )}
        </div>
        <Suspense fallback={null}>
          <SavingsBadge data={badge} label={badgeLabel(badge)} onYellow />
        </Suspense>
      </div>

      <div className="flex flex-col items-center gap-6 px-4 pt-4 pb-16 text-center sm:pb-20">
        <h1 className="font-display text-4xl leading-[1.05] tracking-[-0.02em] text-balance sm:text-6xl">
          {efficient ? "This LLM bill is fine as it is" : `${badge.cut} off this LLM bill`}
        </h1>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className={primaryButton}>
            {HERO.cta}
          </Link>
          <ShareButtons
            path={`/r/${slug}`}
            post={
              efficient
                ? "Checked an LLM bill with Akiba, and it's already efficient:"
                : `${badge.cut} off an LLM bill, by switching to models that are good enough for the job:`
            }
          />
        </div>
      </div>
    </div>
  );
}
