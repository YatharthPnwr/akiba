const SCALE: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  m: 1e6,
  million: 1e6,
  lakh: 1e5,
  lakhs: 1e5,
  crore: 1e7,
  crores: 1e7,
};

/**
 * Every number written in a description, with "6k", "1.2m" and "2 lakh" worked
 * out. A token count found here was typed by the visitor, so it isn't our
 * estimate, whatever the intake model says about it.
 */
export function statedNumbers(text: string): Set<number> {
  const found = new Set<number>();
  for (const [, digits, unit] of text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?(k|m|thousand|million|lakhs?|crores?)?\b/gi)) {
    found.add(Math.round(Number(digits.replaceAll(",", "")) * (unit ? SCALE[unit.toLowerCase()] : 1)));
  }
  return found;
}
