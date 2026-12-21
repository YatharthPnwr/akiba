/**
 * Parsing for the workload form's number fields. Inputs are plain text (not
 * type="number"), so people can type "50,000" and we decide what is valid.
 */

export type FieldResult<T> = { ok: true; value: T } | { ok: false; message: string };

const groupFormat = new Intl.NumberFormat("en-US");

/** Remove the separators people type in big numbers: commas, spaces, underscores. */
function clean(text: string): string {
  return text.trim().replace(/[,_\s]/g, "");
}

/** A whole number between min and max, e.g. "50,000" -> 50000. */
export function parseCount(text: string, min: number, max: number): FieldResult<number> {
  const raw = clean(text);
  if (raw === "") return { ok: false, message: "Enter a number." };
  if (!/^\d+$/.test(raw)) return { ok: false, message: "Enter a whole number, like 50,000." };
  const value = Number(raw);
  if (value < min) return { ok: false, message: `Must be at least ${groupFormat.format(min)}.` };
  if (value > max) return { ok: false, message: `Must be at most ${groupFormat.format(max)}.` };
  return { ok: true, value };
}

/** A percentage from 0 to 100, returned as a share from 0 to 1 ("60" -> 0.6). */
export function parsePercent(text: string): FieldResult<number> {
  const raw = clean(text).replace(/%$/, "");
  if (raw === "") return { ok: false, message: "Enter a percentage from 0 to 100." };
  if (!/^\d+(\.\d+)?$/.test(raw)) return { ok: false, message: "Enter a number from 0 to 100." };
  const value = Number(raw);
  if (value > 100) return { ok: false, message: "Must be 100% or less." };
  return { ok: true, value: value / 100 };
}

/** Like parsePercent, but an empty field means "not set". */
export function parseOptionalPercent(text: string): FieldResult<number | undefined> {
  return clean(text) === "" ? { ok: true, value: undefined } : parsePercent(text);
}

/** 50000 -> "50,000", for showing a count in a text input. */
export function formatCount(value: number): string {
  return groupFormat.format(value);
}

/** 0.6 -> "60", 0.125 -> "12.5". At most two decimals, no trailing zeros. */
export function formatPercent(share: number | undefined): string {
  if (share === undefined) return "";
  return String(Math.round(share * 10_000) / 100);
}
