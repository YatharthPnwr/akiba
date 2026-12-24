"use client";

import { useState } from "react";
import { secondaryButton } from "../ui";

/** Post the report on X, or copy its link. */
export function ShareButtons({ path, post }: { path: string; post: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => new URL(path, window.location.origin).href;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
    } catch {
      // Clipboard blocked: the address bar still has the link.
    }
  }

  return (
    <>
      <button
        type="button"
        className={secondaryButton}
        onClick={() =>
          window.open(
            `https://x.com/intent/post?text=${encodeURIComponent(post)}&url=${encodeURIComponent(url())}`,
            "_blank",
            "noopener,noreferrer",
          )
        }
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
          <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L1 2h6.4l4.4 5.9zm-1.1 18.1h1.7L6.5 3.8H4.7z" />
        </svg>
        Post on X
      </button>
      <button type="button" className={secondaryButton} onClick={copy}>
        {copied ? "Copied" : "Copy link"}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </>
  );
}
