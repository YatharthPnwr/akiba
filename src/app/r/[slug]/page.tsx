import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SavingsBadge } from "@/components/badge/SavingsBadge";
import { Results } from "@/components/results/Results";
import { badgeData } from "@/lib/results/badge";
import { getReport } from "@/lib/reports/get";

export async function generateMetadata(props: PageProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const report = await getReport(slug);
  if (!report) return { title: "Report not found · Akiba" };

  const badge = badgeData(report.result, report.inputs, new Date(report.createdAt));
  const title = badge.efficient
    ? "This LLM workload is already efficient · Akiba"
    : `${badge.headline} a year off this LLM bill · Akiba`;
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
  const label = badge.efficient
    ? `Akiba cost pass: already efficient, ${badge.today} today.`
    : `Akiba cost pass: ${badge.headline} saved a year. Today ${badge.today}, optimised ${badge.optimised}.`;

  return (
    <Results
      lines={report.inputs}
      result={report.result}
      badge={
        <Suspense fallback={<div className="h-[33rem] sm:h-[38rem]" />}>
          <SavingsBadge data={badge} label={label} />
        </Suspense>
      }
    />
  );
}

/** A shared report: read-only, no email, company or IP. */
export default function ReportPage(props: PageProps<"/r/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      <header className="flex flex-col gap-2">
        <Link href="/" className="w-fit text-sm font-semibold tracking-wide text-muted-foreground hover:text-foreground">
          Akiba
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">A shared LLM cost report</h1>
        <p className="text-sm text-muted-foreground">
          Someone ran their workload through Akiba and shared the result. Prices are public list
          prices from each provider&apos;s official page.
        </p>
      </header>

      <Suspense fallback={<p className="text-muted-foreground">Loading the report…</p>}>
        <Report params={props.params} />
      </Suspense>

      <section className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">What would your bill look like?</h2>
        <p className="text-sm text-muted-foreground">Describe your own workload. It takes about a minute.</p>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Check my LLM bill
        </Link>
      </section>
    </main>
  );
}
