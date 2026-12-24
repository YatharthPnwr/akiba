import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SavingsBadge } from "@/components/badge/SavingsBadge";
import { Receipt } from "@/components/Receipt";
import { Results } from "@/components/results/Results";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { HERO } from "@/lib/copy";
import { badgeData, badgeLabel } from "@/lib/results/badge";
import { getReport } from "@/lib/reports/get";

export async function generateMetadata(props: PageProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const report = await getReport(slug);
  if (!report) return { title: "Report not found | Akiba" };

  const badge = badgeData(report.result, report.inputs, new Date(report.createdAt));
  const title = badge.efficient
    ? "This LLM workload is already efficient | Akiba"
    : `${badge.headline} a year off this LLM bill | Akiba`;
  const description = `Today ${badge.today}, optimised ${badge.optimised} (${badge.cut} less). Cheaper models, caching, batching and routing, from official list prices.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function Report({ params }: { params: PageProps<"/r/[slug]">["params"] }) {
  const { slug } = await params;
  const report = await getReport(slug);
  if (!report) notFound();

  const badge = badgeData(report.result, report.inputs, new Date(report.createdAt));

  return (
    <div className="flex flex-col gap-20">
      <Results lines={report.inputs} result={report.result} />
      <div className="grid grid-cols-1 items-center gap-x-16 gap-y-12 lg:grid-cols-2">
        <Suspense fallback={<div className="h-[33rem] sm:h-[38rem]" />}>
          <SavingsBadge data={badge} label={badgeLabel(badge)} />
        </Suspense>
        <div className="mx-auto w-full max-w-sm">
          <Receipt lines={report.inputs} result={report.result} title="Shared LLM bill" pricesFrom={report.pricingVersion} />
        </div>
      </div>
    </div>
  );
}

/** A shared report: read-only, no email, company or IP. */
export default function ReportPage(props: PageProps<"/r/[slug]">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-6 lg:pt-14">
        <header className="mb-12 flex flex-col gap-4">
          <h1 className="font-display text-4xl leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
            One LLM bill, checked
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground text-pretty">
            Someone described how they use AI models and shared the result. Every price is the
            provider&apos;s public list price on the day it was checked.
          </p>
        </header>

        <Suspense fallback={<p className="text-muted-foreground">Loading the report…</p>}>
          <Report params={props.params} />
        </Suspense>

        <section
          aria-labelledby="own-bill"
          className="mt-24 flex flex-col items-start gap-5 rounded-2xl bg-accent p-6 text-accent-foreground sm:flex-row sm:items-center sm:justify-between sm:p-10"
        >
          <div className="flex flex-col gap-2">
            <h2 id="own-bill" className="font-display text-2xl leading-tight tracking-[-0.01em] sm:text-3xl">
              What should yours be?
            </h2>
            <p>Describe your usage in a sentence or two. It&apos;s free and there&apos;s no login.</p>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-12 shrink-0 items-center rounded-xl bg-[#14171f] px-6 font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14171f] focus-visible:ring-offset-2 focus-visible:ring-offset-accent"
          >
            {HERO.cta}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
