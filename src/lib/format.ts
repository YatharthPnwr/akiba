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

/** Whole dollars for headline figures, e.g. 1234.5 -> "$1,235". */
export function formatUsdWhole(amount: number): string {
  // Avoid "-$0" for tiny negative float noise.
  return wholeUsd.format(Math.abs(amount) < 0.5 ? 0 : amount);
}
