import type { LeverKey } from "@/lib/engine/types";

const PATHS: Record<LeverKey, string> = {
  // Two arrows swapping places.
  downgrade: "M3.5 7h11M11.5 3.5L15 7l-3.5 3.5M16.5 13h-11M8.5 9.5L5 13l3.5 3.5",
  // One path splitting in two.
  routing: "M2.5 10H6c4 0 3.5-5 7.5-5H17M6 10c4 0 3.5 5 7.5 5H17M14.5 2.5L17 5l-2.5 2.5M14.5 12.5L17 15l-2.5 2.5",
  // Stacked layers.
  caching: "M10 2.5l7.5 4-7.5 4-7.5-4zM2.5 10.2l7.5 4 7.5-4M2.5 13.7l7.5 4 7.5-4",
  // A moon: it runs overnight.
  batch: "M16.5 12.2A7 7 0 117.8 3.5a5.6 5.6 0 008.7 8.7z",
  // A price tag.
  commit: "M10.8 2.8H17a.2.2 0 01.2.2v6.2L9.3 17.1a.6.6 0 01-.8 0l-5.6-5.6a.6.6 0 010-.8zM13.7 6.3h.02",
};

export function LeverIcon({ lever, className = "size-5" }: { lever: LeverKey; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[lever]} />
    </svg>
  );
}
