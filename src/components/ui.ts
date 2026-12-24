/** Shared class strings, so every button, field and card looks and focuses the same way. */

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const buttonBase = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-[background-color,border-color,opacity,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 ${focusRing}`;

export const primaryButton = `${buttonBase} bg-primary text-primary-foreground hover:opacity-90`;
export const secondaryButton = `${buttonBase} border border-border bg-card hover:border-foreground/40`;
export const quietButton = `${buttonBase} px-3 font-medium text-muted-foreground hover:bg-muted hover:text-foreground`;

export const inputClass = `h-11 w-full rounded-lg border border-border bg-field px-3 transition-colors hover:border-foreground/30 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`;

export const checkboxClass =
  "size-4 shrink-0 accent-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

export const cardClass = "rounded-2xl border border-border bg-card";

export const sectionHeading = "font-display text-2xl tracking-[-0.01em] text-balance sm:text-[2rem] sm:leading-tight";
