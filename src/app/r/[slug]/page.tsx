import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Charts } from "@/components/report/Charts";
import { Poster } from "@/components/report/Poster";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { HERO } from "@/lib/copy";
import { badgeData } from "@/lib/results/badge";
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

type ReportParams = { params: PageProps<"/r/[slug]">["params"] };

async function ReportPoster({ params }: ReportParams) {
  const { slug } = await params;
  const report = await getReport(slug);
  if (!report) notFound();
  return (
    <Poster
      lines={report.inputs}
      result={report.result}
      badge={badgeData(report.result, report.inputs, new Date(report.createdAt))}
      slug={slug}
    />
  );
}

async function ReportCharts({ params }: ReportParams) {
  const { slug } = await params;
  const report = await getReport(slug);
  // The poster above shows the not-found page.
  return report && <Charts lines={report.inputs} result={report.result} pricesFrom={report.pricingVersion} />;
}

/** A shared report: read-only, no email, company or IP. */
export default function ReportPage(props: PageProps<"/r/[slug]">) {
  return (
    <>
      <div className="drop-shadow-[0_14px_20px_rgb(20_23_31/0.12)]">
        <div className="relative isolate on-yellow torn-edge">
          <div aria-hidden className="absolute inset-0 -z-10 halftone" />
          <div className="relative z-10">
            <SiteHeader clearMiddle />
          </div>
          <Suspense fallback={<div className="h-[46rem] sm:h-[52rem]" />}>
            <ReportPoster params={props.params} />
          </Suspense>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-6 lg:pt-14">
        <Suspense fallback={null}>
          <ReportCharts params={props.params} />
        </Suspense>

        <section
          aria-labelledby="own-bill"
          className="mt-16 flex flex-col items-start gap-6 rounded-2xl bg-[#14171f] p-6 text-white ring-1 ring-white/10 sm:mt-20 sm:flex-row sm:items-center sm:justify-between sm:p-10"
        >
          <h2 id="own-bill" className="font-display text-3xl leading-tight tracking-[-0.01em] sm:text-4xl">
            What should yours be?
          </h2>
          <Link
            href="/"
            className="inline-flex min-h-12 shrink-0 items-center rounded-xl bg-[#ffd91a] px-6 font-semibold text-[#14171f] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#14171f]"
          >
            {HERO.cta}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
