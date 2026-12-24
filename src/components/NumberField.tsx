"use client";

import { useId, useState } from "react";
import type { FieldResult } from "@/lib/workload/fields";
import { inputClass } from "./ui";
import { EstimateTag } from "./workload/EstimateTag";

interface NumberFieldProps<T> {
  label: string;
  hint?: string;
  value: T;
  parse: (text: string) => FieldResult<T>;
  format: (value: T) => string;
  /** Called only with valid values, so the workload never holds a bad number. */
  onChange: (value: T) => void;
  /** Told when the typed text turns valid or invalid, so totals can wait for a fix. */
  onValidityChange?: (valid: boolean) => void;
  inputMode: "numeric" | "decimal";
  suffix?: string;
  placeholder?: string;
  /** We estimated this value; shows a tag until the user edits it. */
  estimated?: boolean;
}

/**
 * A text input for numbers. It keeps what the user typed, passes valid values
 * up as they type, and shows an error only after the field loses focus.
 */
export function NumberField<T>({
  label,
  hint,
  value,
  parse,
  format,
  onChange,
  onValidityChange,
  inputMode,
  suffix,
  placeholder,
  estimated = false,
}: NumberFieldProps<T>) {
  const id = useId();
  const [text, setText] = useState(() => format(value));
  const [touched, setTouched] = useState(false);

  const result = parse(text);
  const error = touched && !result.ok ? result.message : null;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
        {label} {estimated && <EstimateTag />}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          spellCheck={false}
          value={text}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          onChange={(e) => {
            setText(e.target.value);
            const next = parse(e.target.value);
            if (next.ok) onChange(next.value);
            if (next.ok !== result.ok) onValidityChange?.(next.ok);
          }}
          onBlur={() => {
            setTouched(true);
            if (result.ok) setText(format(result.value));
          }}
          className={`${inputClass} tabular-nums ${suffix ? "pr-8" : ""} ${error ? "border-destructive" : ""}`}
        />
        {suffix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
          >
            {suffix}
          </span>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
