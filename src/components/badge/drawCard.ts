/**
 * Paints the badge faces and the lanyard strap onto 2D canvases, which the
 * 3D scene uses as textures. Browser only.
 */
import type { BadgeData } from "@/lib/results/badge";

/** Card size in world units (an ID-1 card in portrait is about 54 x 86 mm). */
export const CARD_W = 1.6;
export const CARD_H = 2.25;
export const CARD_RADIUS = 0.11;

/** Texture size: 640 px per world unit keeps text sharp when the card is close. */
export const TEX_W = 1024;
export const TEX_H = 1440;

const INK = "#f4f4f5";
const INK_MUTED = "rgba(244,244,245,0.58)";
const ACCENT = "#338ced";

function font(weight: number, size: number, family: string) {
  return `${weight} ${size}px ${family}`;
}

/** The page's own font (next/font gives it a generated family name). */
export function pageFontFamily(): string {
  return getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Dark card stock with a soft accent glow and fine engraved arcs. */
function paintStock(ctx: CanvasRenderingContext2D) {
  const base = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
  base.addColorStop(0, "#17181b");
  base.addColorStop(0.55, "#0c0d0f");
  base.addColorStop(1, "#060607");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  const glow = ctx.createRadialGradient(TEX_W * 0.95, TEX_H * 0.05, 0, TEX_W * 0.95, TEX_H * 0.05, TEX_W * 0.9);
  glow.addColorStop(0, "rgba(51,140,237,0.42)");
  glow.addColorStop(1, "rgba(51,140,237,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Guilloche-style arcs, barely visible: they catch the light as the card turns.
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.045)";
  ctx.lineWidth = 1.5;
  for (let r = 120; r < 1500; r += 22) {
    ctx.beginPath();
    ctx.arc(TEX_W * 1.05, TEX_H * 1.02, r, Math.PI, Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

/** The slot punched near the top, where the clip goes through. */
function paintSlot(ctx: CanvasRenderingContext2D) {
  roundRect(ctx, TEX_W / 2 - 80, 46, 160, 30, 15);
  ctx.fillStyle = "#020203";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Draw text, shrinking the font until it fits maxWidth. */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: number,
  size: number,
  family: string,
) {
  let s = size;
  ctx.font = font(weight, s, family);
  while (ctx.measureText(text).width > maxWidth && s > 24) {
    s -= 4;
    ctx.font = font(weight, s, family);
  }
  ctx.fillText(text, x, y);
}

export function drawFront(canvas: HTMLCanvasElement, data: BadgeData, family: string) {
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d")!;
  const pad = 84;
  const inner = TEX_W - pad * 2;
  paintStock(ctx);
  paintSlot(ctx);
  ctx.textBaseline = "alphabetic";

  // Header: wordmark left, card type right.
  ctx.fillStyle = INK;
  ctx.letterSpacing = "8px";
  ctx.font = font(700, 52, family);
  ctx.fillText("AKIBA", pad, 190);
  ctx.letterSpacing = "4px";
  ctx.fillStyle = INK_MUTED;
  ctx.font = font(600, 30, family);
  ctx.textAlign = "right";
  ctx.fillText("LLM COST PASS", TEX_W - pad, 186);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(pad, 236, inner, 2);

  // Headline.
  ctx.letterSpacing = "4px";
  ctx.fillStyle = INK_MUTED;
  ctx.font = font(600, 34, family);
  ctx.fillText(data.efficient ? "ALREADY EFFICIENT" : "ANNUAL SAVINGS", pad, 400);
  ctx.letterSpacing = "-5px";
  ctx.fillStyle = INK;
  fitText(ctx, data.headline, pad - 6, 590, inner, 700, 200, family);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = INK_MUTED;
  fitText(ctx, data.headlineCaption, pad, 662, inner, 500, 42, family);

  // Stats row.
  const stats: [string, string][] = [
    ["TODAY", data.today],
    ["OPTIMISED", data.optimised],
    ["CUT", data.cut],
  ];
  const colW = inner / 3;
  stats.forEach(([label, value], i) => {
    const x = pad + colW * i;
    ctx.letterSpacing = "3px";
    ctx.fillStyle = INK_MUTED;
    ctx.font = font(600, 30, family);
    ctx.fillText(label, x, 820);
    ctx.letterSpacing = "-1px";
    ctx.fillStyle = INK;
    fitText(ctx, value, x, 900, colW - 20, 650, 66, family);
  });
  ctx.letterSpacing = "0px";
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(pad, 980, inner, 2);

  // Top lever chip.
  if (data.topLever) {
    const label = `TOP LEVER · ${data.topLever.toUpperCase()}`;
    ctx.letterSpacing = "3px";
    ctx.font = font(650, 32, family);
    const w = Math.min(inner, ctx.measureText(label).width + 64);
    roundRect(ctx, pad, 1040, w, 80, 40);
    ctx.fillStyle = "rgba(51,140,237,0.18)";
    ctx.fill();
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#d6e8fc";
    fitText(ctx, label, pad + 32, 1092, w - 64, 650, 32, family);
  }

  ctx.letterSpacing = "0px";
  ctx.fillStyle = INK_MUTED;
  fitText(ctx, data.workload, pad, 1236, inner, 500, 40, family);

  ctx.letterSpacing = "3px";
  ctx.font = font(600, 28, family);
  ctx.fillText(`ISSUED ${data.issued.toUpperCase()}`, pad, 1350);
  ctx.textAlign = "right";
  ctx.fillText("LIST PRICES", TEX_W - pad, 1350);
  ctx.textAlign = "left";
  ctx.letterSpacing = "0px";
}

export function drawBack(canvas: HTMLCanvasElement, family: string) {
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d")!;
  paintStock(ctx);
  paintSlot(ctx);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  ctx.font = font(800, 620, family);
  ctx.fillText("A", TEX_W / 2, 940);

  ctx.fillStyle = INK;
  ctx.letterSpacing = "18px";
  ctx.font = font(700, 64, family);
  ctx.fillText("AKIBA", TEX_W / 2 + 9, 760);

  ctx.letterSpacing = "0px";
  ctx.fillStyle = INK_MUTED;
  ctx.font = font(500, 32, family);
  ctx.fillText("Find the savings in your LLM bill", TEX_W / 2, 830);
  ctx.letterSpacing = "3px";
  ctx.font = font(600, 22, family);
  ctx.fillText("ESTIMATE FROM PUBLIC LIST PRICES", TEX_W / 2, 1340);
  ctx.textAlign = "left";
  ctx.letterSpacing = "0px";
}

/** One repeat of the woven strap: dark band, accent edges, wordmark. */
export function drawStrap(canvas: HTMLCanvasElement, family: string) {
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0e0f11";
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, 1024, 10);
  ctx.fillRect(0, 118, 1024, 10);
  ctx.fillStyle = "#e4e4e7";
  ctx.letterSpacing = "10px";
  ctx.font = font(700, 46, family);
  ctx.textBaseline = "middle";
  ctx.fillText("AKIBA", 40, 66);
  ctx.fillStyle = "rgba(228,228,231,0.55)";
  ctx.font = font(500, 34, family);
  ctx.fillText("LLM COST PASS", 330, 66);
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(900, 64, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.letterSpacing = "0px";
}
