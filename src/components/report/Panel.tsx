import type { ReactNode } from "react";
import { cardClass } from "../ui";

/** One chart on the shared report: a short title, one line under it at most, and the picture. */
export function Panel({ title, note, className = "", children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`${cardClass} flex min-w-0 flex-col gap-6 p-5 sm:p-7 ${className}`}>
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl leading-tight tracking-[-0.01em] sm:text-2xl">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}
