/**
 * Paints the badge faces and the lanyard strap onto 2D canvases, which the
 * 3D scene uses as textures. Browser only.
 */
import { getModel } from "@/lib/pricing/catalog";
import type { BadgeData } from "@/lib/results/badge";
import { LOGOS } from "../model/logos";
import { brandOf } from "../model/ModelLogo";

/** Card size in world units (an ID-1 card in portrait is about 54 x 86 mm). */
export const CARD_W = 1.6;
export const CARD_H = 2.25;
export const CARD_RADIUS = 0.11;

/** Texture size: 640 px per world unit keeps text sharp when the card is close. */
export const TEX_W = 1024;
export const TEX_H = 1440;

const INK = "#f4f4f5";
const INK_MUTED = "rgba(244,244,245,0.58)";
const ACCENT = "#ffd91a";

function font(weight: number, size: number, family: string) {
  return `${weight} ${size}px ${family}`;
}

/** The page's own font (next/font gives it a generated family name). */
export function pageFontFamily(): string {
  return getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
}

/** The headline font, for the wordmark and the big number. */
function displayFontFamily(): string {
  const name = getComputedStyle(document.documentElement).getPropertyValue("--font-dela-gothic").trim();
  return name || pageFontFamily();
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
  glow.addColorStop(0, "rgba(255,217,26,0.30)");
  glow.addColorStop(1, "rgba(255,217,26,0)");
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

/** A model's logo on a white tile, like ModelTile on the page. */
function drawTile(ctx: CanvasRenderingContext2D, modelId: string, x: number, y: number, size: number, state: "out" | "in" | "keep") {
  const pad = size * 0.2;
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, 0, 0, size, size, size * 0.22);
  ctx.fillStyle = "#fff";
  ctx.fill();
  if (state !== "out") {
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = size * 0.055;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(pad, pad);
  ctx.scale((size - 2 * pad) / 24, (size - 2 * pad) / 24);
  if (state === "out") ctx.globalAlpha = 0.4;
  for (const { d, fill } of LOGOS[brandOf(getModel(modelId))].paths) {
    ctx.fillStyle = state === "out" ? "#5b626e" : fill;
    ctx.fill(new Path2D(d), "evenodd");
  }
  ctx.restore();
  if (state === "out") {
    ctx.beginPath();
    ctx.moveTo(size * 0.06, size * 0.94);
    ctx.quadraticCurveTo(size * 0.46, size * 0.58, size * 0.94, size * 0.06);
    ctx.strokeStyle = "#e0454a";
    ctx.lineWidth = size * 0.1;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, length: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + length, y);
  ctx.moveTo(x + length - 26, y - 26);
  ctx.lineTo(x + length, y);
  ctx.lineTo(x + length - 26, y + 26);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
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

  ctx.fillStyle = ACCENT;
  ctx.letterSpacing = "0px";
  ctx.font = font(400, 56, displayFontFamily());
  ctx.fillText("Akiba", pad, 190);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(pad, 236, inner, 2);

  // The number people look for first.
  ctx.letterSpacing = "-4px";
  ctx.fillStyle = ACCENT;
  fitText(ctx, data.headline, pad - 6, 436, inner, 400, 196, displayFontFamily());
  ctx.letterSpacing = "0px";
  ctx.fillStyle = INK_MUTED;
  fitText(ctx, data.headlineCaption, pad, 512, inner, 500, 42, family);

  // The swap: today's model crossed out, and what takes over.
  const { from, to } = data.swap;
  const stays = to.includes(from);
  const top = 610;
  const size = 250;
  const right = TEX_W - pad;
  if (stays && to.length === 1) {
    drawTile(ctx, from, pad, top, size, "keep");
  } else {
    drawTile(ctx, from, pad, top, size, stays ? "keep" : "out");
    // Two models share the space of one when easy requests are routed.
    const each = to.length === 1 ? size : 190;
    const gap = 28;
    const width = each * to.length + gap * (to.length - 1);
    to.forEach((id, i) => drawTile(ctx, id, right - width + i * (each + gap), top + (size - each) / 2, each, "in"));
    const start = pad + size + 40;
    drawArrow(ctx, start, top + size / 2, right - width - 40 - start);
  }

  // Before and after, and how much of the bill is left.
  const before = data.today.replace("/mo", "");
  const after = data.optimised.replace("/mo", "");
  if (data.efficient) {
    ctx.fillStyle = INK;
    fitText(ctx, "Keep it", pad + size + 56, top + size / 2 + 26, inner - size - 56, 400, 84, displayFontFamily());
  } else {
    ctx.font = font(600, 68, family);
    ctx.fillStyle = INK_MUTED;
    ctx.fillText(before, pad, 992);
    ctx.fillRect(pad - 6, 966, ctx.measureText(before).width + 12, 6);
    ctx.textAlign = "right";
    ctx.fillStyle = INK;
    ctx.fillText(after, right, 992);
    ctx.textAlign = "left";
  }

  const barY = 1050;
  roundRect(ctx, pad, barY, inner, 84, 20);
  ctx.fillStyle = data.efficient ? INK : ACCENT;
  ctx.fill();
  if (!data.efficient) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = INK;
    ctx.fillRect(pad, barY, Math.max(8, inner * data.left), 84);
    ctx.restore();
    ctx.fillStyle = "#14171f";
    ctx.font = font(700, 46, family);
    ctx.textAlign = "right";
    ctx.fillText(`${data.cut} off`, right - 28, barY + 58);
    ctx.textAlign = "left";
  }

  ctx.fillStyle = INK_MUTED;
  fitText(ctx, data.workload, pad, 1330, inner - 270, 500, 40, family);
  ctx.font = font(500, 36, family);
  ctx.textAlign = "right";
  ctx.fillText(data.issued, right, 1330);
  ctx.textAlign = "left";
}

export function drawBack(canvas: HTMLCanvasElement, family: string) {
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d")!;
  paintStock(ctx);
  paintSlot(ctx);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  ctx.font = font(400, 620, displayFontFamily());
  ctx.fillText("A", TEX_W / 2, 940);

  ctx.fillStyle = ACCENT;
  ctx.font = font(400, 84, displayFontFamily());
  ctx.fillText("Akiba", TEX_W / 2, 760);

  ctx.letterSpacing = "0px";
  ctx.fillStyle = INK_MUTED;
  ctx.font = font(500, 32, family);
  ctx.fillText("What should your LLM bill be?", TEX_W / 2, 830);
  ctx.letterSpacing = "3px";
  ctx.font = font(600, 22, family);
  ctx.fillText("ESTIMATE FROM PUBLIC LIST PRICES", TEX_W / 2, 1340);
  ctx.textAlign = "left";
  ctx.letterSpacing = "0px";
}

/** One repeat of the woven strap: yellow with a dark wordmark, or the other way round on a yellow page. */
export function drawStrap(canvas: HTMLCanvasElement, family: string, onYellow = false) {
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = onYellow ? "#14171f" : ACCENT;
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = onYellow ? ACCENT : "#14171f";
  ctx.letterSpacing = "0px";
  ctx.font = font(400, 58, displayFontFamily());
  ctx.textBaseline = "middle";
  ctx.fillText("Akiba", 40, 62);
  ctx.letterSpacing = "6px";
  ctx.font = font(600, 34, family);
  ctx.fillText("LLM COST PASS", 330, 66);
  ctx.beginPath();
  ctx.arc(900, 64, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.letterSpacing = "0px";
}
