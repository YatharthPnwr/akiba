"use client";

import { useState } from "react";
import { formatUsdWhole } from "@/lib/format";

const MONTHS = 12;

/**
 * What a year costs on both plans. The gap between the two lines is the money
 * saved; slide across it to see any month. The slider is a real range input, so
 * it works by mouse, touch and keyboard.
 */
export function YearChart({ today, after }: { today: number; after: number }) {
  const [month, setMonth] = useState(MONTHS);
  const max = Math.max(today, after) * MONTHS || 1;
  const x = (m: number) => (m / MONTHS) * 100;
  const y = (perMonth: number, m: number) => 100 - ((perMonth * m) / max) * 100;
  const wedge = (m: number) => `0,100 ${x(m)},${y(today, m)} ${x(m)},${y(after, m)}`;
  const saved = (today - after) * month;
  const ends = [
    { label: "as it is", total: today * MONTHS, top: 0 },
    // Never closer than one label to the line above it.
    { label: "with the plan", total: after * MONTHS, top: Math.min(86, Math.max(18, y(after, MONTHS) - 7)) },
  ];

  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)_auto] grid-rows-[minmax(18rem,1fr)_auto] gap-3">
      <div
        className="relative rounded-lg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-4 has-[:focus-visible]:ring-offset-card"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          setMonth(Math.min(MONTHS, Math.max(1, Math.round(((e.clientX - box.left) / box.width) * MONTHS))));
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && setMonth(MONTHS)}
      >
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          {[25, 50, 75].map((line) => (
            <path key={line} d={`M0 ${line}H100`} stroke="currentColor" strokeOpacity=".1" vectorEffect="non-scaling-stroke" />
          ))}
          <polygon points={wedge(MONTHS)} fill="#ffd91a" fillOpacity=".28" />
          <polygon points={wedge(month)} fill="#ffd91a" />
          <path d="M0 100H100" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {[today, after].map((perMonth, i) => (
            <path
              key={i}
              d={`M0 100L100 ${y(perMonth, MONTHS)}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path
            d={`M${x(month)} ${y(today, month)}V${y(after, month)}`}
            stroke="#14171f"
            strokeWidth="2"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* The corner above the lines is always empty. */}
        <span aria-hidden className="pointer-events-none absolute top-0 left-0">
          <span className="highlight px-1.5 font-display text-2xl leading-none tabular-nums sm:text-4xl">{formatUsdWhole(saved)}</span>
          <span className="mt-2 block text-sm text-muted-foreground">
            kept after {month} {month === 1 ? "month" : "months"}
          </span>
        </span>
        <input
          type="range"
          min={1}
          max={MONTHS}
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          aria-label="Months from now"
          aria-valuetext={`${formatUsdWhole(saved)} saved after ${month} ${month === 1 ? "month" : "months"}`}
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
      <div aria-hidden className="relative w-20 sm:w-24">
        {ends.map(({ label, total, top }) => (
          <span key={label} className="absolute left-0 text-xs leading-tight text-muted-foreground sm:text-sm" style={{ top: `${top}%` }}>
            <span className="block font-semibold text-foreground tabular-nums">{formatUsdWhole(total)}</span>
            {label}
          </span>
        ))}
      </div>
      <div aria-hidden className="relative h-4 text-xs text-muted-foreground tabular-nums">
        <span className="absolute left-0">Now</span>
        {[3, 6, 9].map((m) => (
          <span key={m} className="absolute -translate-x-1/2" style={{ left: `${x(m)}%` }}>
            {m}
          </span>
        ))}
        <span className="absolute right-0">12 months</span>
      </div>
    </div>
  );
}
