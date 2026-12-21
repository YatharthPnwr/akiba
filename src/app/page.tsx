import { Suspense } from "react";
import { WorkloadForm, WorkloadFormSkeleton } from "@/components/WorkloadForm";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      {/* Placeholder hero: the final copy comes from LANDING_COPY.md. */}
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold tracking-wide text-muted-foreground">Akiba</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          See what your LLM bill could be
        </h1>
        <p className="max-w-prose text-muted-foreground text-pretty">
          Describe each feature that calls an LLM. Akiba checks cheaper models that still meet your
          quality bar, plus caching, batching and routing, using prices from each provider&apos;s
          official page.
        </p>
      </header>

      <section aria-labelledby="workload-heading" className="flex flex-col gap-4">
        <h2 id="workload-heading" className="text-xl font-semibold">
          Your workload
        </h2>
        <Suspense fallback={<WorkloadFormSkeleton />}>
          <WorkloadForm />
        </Suspense>
      </section>
    </main>
  );
}
