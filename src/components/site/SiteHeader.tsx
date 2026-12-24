import Link from "next/link";
import { REPO_URL } from "@/lib/copy";
import { focusRing } from "../ui";
import { Wordmark } from "./Wordmark";

const linkClass = `inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground ${focusRing}`;

/** `clearMiddle` keeps the centre free on phones, for the strap that hangs there on a shared report. */
export function SiteHeader({ clearMiddle = false }: { clearMiddle?: boolean }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 pt-4 sm:px-6">
      <Wordmark />
      <nav aria-label="Main" className="-mr-3 flex">
        <Link href="/#how-it-works" className={`${linkClass} ${clearMiddle ? "max-sm:hidden" : ""}`}>
          How it works
        </Link>
        <Link href="/#faq" className={`${linkClass} max-sm:hidden`}>
          FAQ
        </Link>
        <a href={REPO_URL} className={linkClass}>
          GitHub
        </a>
      </nav>
    </header>
  );
}
