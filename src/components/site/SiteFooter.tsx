import { REPO_URL } from "@/lib/copy";
import { focusRing } from "../ui";
import { Wordmark } from "./Wordmark";

const linkClass = `inline-flex min-h-11 items-center rounded-md text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline ${focusRing}`;

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex max-w-md flex-col items-start gap-2">
          <Wordmark />
          <p className="text-sm text-muted-foreground">
            A free tool by Meterline. Meterline is a fictional company and Akiba is a take-home
            project, so nobody will try to sell you anything. Logos belong to their owners.
          </p>
        </div>
        <ul className="flex flex-col sm:flex-row sm:gap-6">
          <li>
            <a href={`${REPO_URL}/blob/main/PRICING_SOURCES.md`} className={linkClass}>
              Every price, with its source
            </a>
          </li>
          <li>
            <a href={`${REPO_URL}/blob/main/MODEL_TIERS.md`} className={linkClass}>
              How models are rated
            </a>
          </li>
          <li>
            <a href={REPO_URL} className={linkClass}>
              Source code
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
