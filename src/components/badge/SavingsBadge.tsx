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
    // Paint after the page font loads, so the card never uses a fallback.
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
export function SavingsBadge({ data, label, onYellow = false }: { data: BadgeData; label: string; onYellow?: boolean }) {
  use(browser("The badge needs the browser's WebGL and fonts."));

  const box = useRef<HTMLDivElement>(null);
  const [use3D] = useState(canRun3D);
  const [near, setNear] = useState(false);
  const [idle, setIdle] = useState(false);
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
    // At the top of a page the card is near from the start, so the 3D code waits for everything else.
    const whenIdle = () => {
      const start = () => !cancelled && setIdle(true);
      if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 1500 });
      else setTimeout(start, 300);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    document.fonts.ready.then(() => {
      if (!cancelled) setFontsReady(true);
    });
    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
      observer.disconnect();
    };
  }, []);

  const show3D = use3D && near && idle && fontsReady;

  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className={onYellow ? "relative h-full" : "relative -mx-4 h-[33rem] overflow-hidden sm:mx-0 sm:h-[38rem] sm:rounded-2xl"}
    >
      {/* Soft spotlight behind the card. The poster has its own, behind the logos too. */}
      {!onYellow && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(closest-side,rgba(255,217,26,0.22),transparent)]"
        />
      )}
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
          <Lanyard data={data} active={visible} onYellow={onYellow} onReady={() => setTimeout(() => setReady(true), 150)} />
        </div>
      )}
      {use3D && (
        <p
          aria-hidden
          className={`pointer-events-none absolute text-muted-foreground ${
            // On the poster a headline follows right below, so the hint sits next to the strap.
            onYellow ? "top-24 left-1/2 ml-9 text-sm font-medium sm:top-28" : "inset-x-0 bottom-3 text-center text-xs"
          }`}
        >
          {onYellow ? "Drag it around" : "Drag the card. Throw it around."}
        </p>
      )}
    </div>
  );
}
