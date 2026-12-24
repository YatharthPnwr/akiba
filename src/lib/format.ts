/** Format a USD amount for display, e.g. 1234.5 -> "$1,234.50". */
export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const wholeUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** Whole dollars for headline figures, e.g. 1234.5 -> "$1,235". Under a dollar it keeps the cents. */
export function formatUsdWhole(amount: number): string {
  const size = Math.abs(amount);
  // Avoid "-$0" for tiny negative float noise.
  if (size < 0.005) return wholeUsd.format(0);
  return size < 1 ? formatUsd(amount) : wholeUsd.format(amount);
}

const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** "$3.4K", for bars on a phone. Below $1,000 it's the same as formatUsdWhole. */
export function formatUsdCompact(amount: number): string {
  return Math.abs(amount) < 1000 ? formatUsdWhole(amount) : compactUsd.format(amount);
}
