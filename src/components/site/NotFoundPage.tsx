import Link from "next/link";
import { HERO } from "@/lib/copy";
import { primaryButton } from "../ui";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** A dead link still leads somewhere useful: the calculator. */
export function NotFoundPage({ title, body }: { title: string; body: string }) {
  return (
    <>
      <title>{`${title} | Akiba`}</title>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start gap-6 px-4 pt-20 pb-10 sm:px-6 lg:pt-28">
        <h1 className="font-display text-4xl leading-tight tracking-[-0.02em] text-balance sm:text-5xl">{title}</h1>
        <p className="max-w-xl text-lg text-muted-foreground text-pretty">{body}</p>
        <Link href="/" className={primaryButton}>
          {HERO.cta}
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
