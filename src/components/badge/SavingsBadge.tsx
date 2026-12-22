"use client";

import dynamic from "next/dynamic";
import { use, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import type { BadgeData } from "@/lib/results/badge";
import { drawFront, pageFontFamily, TEX_H, TEX_W } from "./drawCard";

// three.js and Rapier are big: load them only when the badge is about to show.
const Lanyard = dynamic(() => import("./Lanyard"), { ssr: false });

/** WebGL available and the visitor hasn't asked for less motion. */
function canRun3D(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** The same card face painted flat: the placeholder, and the whole badge without 3D. */
function FlatCard({ data, className = "" }: { data: BadgeData; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(data);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;
    // Paint after the page font loads, so the card uses Geist, not a fallback.
    document.fonts.ready.then(() => {
      if (!cancelled) drawFront(canvas, JSON.parse(key) as BadgeData, pageFontFamily());
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return (
    <canvas
      ref={ref}
      width={TEX_W}
      height={TEX_H}
      aria-hidden
      className={`w-[17rem] rounded-[1.15rem] shadow-2xl shadow-black/40 ring-1 ring-white/10 sm:w-[18.5rem] ${className}`}
    />
  );
}

/**
 * The savings pass. Shows the flat card at once, then swaps in the 3D
 * lanyard once it has loaded. Rendering pauses while it is off screen.
 */
export function SavingsBadge({ data, label }: { data: BadgeData; label: string }) {
  use(browser("The badge needs the browser's WebGL and fonts."));

  const box = useRef<HTMLDivElement>(null);
  const [use3D] = useState(canRun3D);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(el);
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) setFontsReady(true);
    });
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  const show3D = use3D && near && fontsReady;

  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className="relative -mx-4 h-[33rem] overflow-hidden sm:mx-0 sm:h-[38rem] sm:rounded-2xl"
    >
      {/* Soft spotlight behind the card. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(51,140,237,0.18),transparent_60%)]"
      />
      <div
        aria-hidden
        className={`absolute inset-0 flex items-center justify-center pt-16 motion-safe:transition-opacity motion-safe:duration-500 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      >
        <FlatCard data={data} className={use3D ? "" : "-rotate-2"} />
      </div>
      {show3D && (
        <div className="absolute inset-0">
          <Lanyard data={data} active={visible} onReady={() => setTimeout(() => setReady(true), 150)} />
        </div>
      )}
      {use3D && (
        <p
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-muted-foreground"
        >
          Drag the card. Throw it around.
        </p>
      )}
    </div>
  );
}
