import { FAQ } from "@/lib/copy";
import { sectionHeading } from "../ui";

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto mt-24 grid w-full max-w-6xl grid-cols-1 gap-x-16 gap-y-8 px-4 sm:px-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <h2 id="faq-heading" className={sectionHeading}>
        Fair questions
      </h2>
      <div className="flex flex-col">
        {FAQ.map(({ q, a }) => (
          <details key={q} className="group border-t border-border last:border-b">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              {q}
              <svg
                aria-hidden
                viewBox="0 0 16 16"
                className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path d="M8 3v10M3 8h10" strokeLinecap="round" />
              </svg>
            </summary>
            <p className="max-w-prose pb-5 text-muted-foreground text-pretty">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
