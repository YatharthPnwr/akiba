import { Suspense } from "react";
import { WorkloadForm, WorkloadFormSkeleton } from "@/components/WorkloadForm";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 pt-14 pb-16 sm:px-6 sm:pt-24">
      {/* Placeholder hero: the final copy comes from LANDING_COPY.md. */}
      <header className="flex flex-col items-center gap-4 text-center">
        <p className="rounded-full border border-border px-3 py-1 text-xs font-medium tracking-wide text-muted-foreground">
          Akiba · free LLM cost check
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          What should your LLM bill be?
        </h1>
        <p className="max-w-xl text-muted-foreground text-pretty">
          Describe how your product uses AI models. We price it at each provider&apos;s official list
          price and show what cheaper models, caching, batching and routing would save.
        </p>
      </header>

      <Suspense fallback={<WorkloadFormSkeleton />}>
        <WorkloadForm />
      </Suspense>
    </main>
  );
}
