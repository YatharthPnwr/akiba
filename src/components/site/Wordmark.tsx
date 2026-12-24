import Link from "next/link";
import { focusRing } from "../ui";

/** The name on a price tag. Links home. */
export function Wordmark() {
  return (
    <Link
      href="/"
      aria-label="Akiba home"
      className={`inline-flex min-h-11 items-center rounded-md ${focusRing}`}
    >
      <span className="highlight px-2.5 pt-1 pb-1.5 font-display text-lg leading-none tracking-tight">Akiba</span>
    </Link>
  );
}
