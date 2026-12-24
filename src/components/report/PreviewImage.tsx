import { brandOf } from "@/components/model/ModelLogo";
import { LOGOS } from "@/components/model/logos";
import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";
import { getModel, type ModelPrice } from "@/lib/pricing/catalog";
import { badgeData, type BadgeData } from "@/lib/results/badge";
import { modelsBeforeAndAfter } from "@/lib/results/present";

/*
 * Drawn by next/og, which knows flexbox and inline styles but not our CSS, so
 * the colours and the card are written out again here.
 */
const INK = "#14171f";
const YELLOW = "#ffd91a";
/** The headline font's average letter width, in ems. Text here can't be measured, so it is estimated. */
const LETTER = 0.74;
const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (text.length * LETTER)));

/** Print dots that grow towards the corners. */
const DOTS = Array.from({ length: 27 * 50 }, (_, i) => {
  const x = (i % 50) * 24 + 12;
  const y = Math.floor(i / 50) * 24 + 12;
  const distance = Math.hypot((x - 640) / 760, (y - 230) / 470);
  return { x, y, r: Math.min(5, (distance - 0.55) * 8) };
}).filter(({ r }) => r > 0.7);

/** A model's logo on a tile, crossed out when it goes. Drawn as one SVG, which the image renderer supports. */
function Tile({ model, state, size: px, ring }: { model: ModelPrice; state: "out" | "in" | "plain"; size: number; ring: string }) {
  const out = state === "out";
  return (
    <svg width={px} height={px} viewBox="0 0 104 104">
      <rect x="4" y="4" width="96" height="96" rx="22" fill="#fff" stroke={state === "in" ? ring : "#cfd5da"} strokeWidth={state === "in" ? 6 : 2} />
      <g transform="translate(26 26) scale(2.1667)">
        {LOGOS[brandOf(model)].paths.map(({ d, fill }) => (
          <path key={d} d={d} fill={out ? "#a9afb8" : fill} fillRule="evenodd" />
        ))}
      </g>
      {out && <path d="M13 91Q48 60 91 13" fill="none" stroke="#d93a3f" strokeWidth="9" strokeLinecap="round" />}
    </svg>
  );
}

function Arrow({ width, color }: { width: number; color: string }) {
  return (
    <svg width={width} height="28" viewBox={`0 0 ${width} 28`}>
      <path
        d={`M3 14h${width - 8}M${width - 17} 3l12 11-12 11`}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The pass from the page, redrawn for the image renderer. The line's name is left out: it can be in any script. */
function Pass({ data }: { data: BadgeData }) {
  const from = getModel(data.swap.from);
  const to = data.swap.to.map(getModel);
  const stays = to.length === 1 && to[0].id === from.id;
  const before = data.today.replace("/mo", "");
  const after = data.optimised.replace("/mo", "");
  return (
    <div style={{ position: "absolute", top: -80, right: 84, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(5deg)" }}>
      <div style={{ display: "flex", width: 40, height: 144, background: INK }} />
      <div style={{ display: "flex", width: 34, height: 38, marginTop: -4, marginBottom: -16, background: "#b9bec6", borderRadius: 5 }} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 372,
          height: 508,
          padding: "26px 32px 28px",
          borderRadius: 28,
          background: "linear-gradient(150deg, #3a3416 0%, #17181b 38%, #08090a 100%)",
          boxShadow: "0 30px 50px rgba(20,23,31,0.38)",
          color: "#f4f4f5",
          fontFamily: "Mono",
        }}
      >
        <div style={{ display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", width: 62, height: 12, borderRadius: 6, background: "#000" }} />
        </div>
        <div style={{ display: "flex", marginTop: 10, fontFamily: "Dela", fontSize: 24, color: YELLOW }}>Akiba</div>
        <div style={{ display: "flex", fontFamily: "Dela", fontSize: fit(data.headline, 308, 72), lineHeight: 1.1, letterSpacing: -2, color: YELLOW, marginTop: 6 }}>
          {data.headline}
        </div>
        <div style={{ display: "flex", fontSize: 18, color: "#a6a8ae", marginTop: 6 }}>{data.headlineCaption}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: stays ? "flex-start" : "space-between", gap: stays ? 22 : 0, marginTop: 26 }}>
          <Tile model={from} state={stays ? "in" : to.some((m) => m.id === from.id) ? "plain" : "out"} size={96} ring={YELLOW} />
          {data.efficient && <div style={{ display: "flex", fontFamily: "Dela", fontSize: 38 }}>Keep it</div>}
          {!stays && <Arrow width={to.length > 1 ? 44 : 84} color="#f4f4f5" />}
          {!stays && (
            <div style={{ display: "flex", gap: 8 }}>
              {to.map((m) => (
                <Tile key={m.id} model={m} state="in" size={to.length > 1 ? 74 : 96} ring={YELLOW} />
              ))}
            </div>
          )}
        </div>
        {!data.efficient && (
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, fontSize: 28 }}>
            <div style={{ display: "flex", color: "#a6a8ae", textDecoration: "line-through" }}>{before}</div>
            <div style={{ display: "flex" }}>{after}</div>
          </div>
        )}
        <div style={{ display: "flex", height: 30, marginTop: data.efficient ? 32 : 12, borderRadius: 8, overflow: "hidden", background: data.efficient ? "#f4f4f5" : YELLOW }}>
          <div style={{ display: "flex", width: Math.max(4, Math.round(308 * data.left)), height: 30, background: "#f4f4f5" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto", fontSize: 16, color: "#a6a8ae" }}>
          <div style={{ display: "flex" }}>LLM cost pass</div>
          <div style={{ display: "flex" }}>{data.issued}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * The link preview, as the same poster the page opens with: the models that go
 * and the ones that take over, how much comes off, and the pass with the yearly
 * saving. The bottom edge stays empty because X prints the page title there.
 */
export function PreviewImage({ report }: { report: { lines: readonly WorkloadLine[]; result: EngineResult; issuedOn: Date } | null }) {
  const data = report && badgeData(report.result, report.lines, report.issuedOn);
  const swap = report && modelsBeforeAndAfter(report.lines, report.result);
  const [big, tail] = !data
    ? ["LLM bill", "What should yours be?"]
    : data.efficient
      ? ["Keep it", "This LLM bill is fine"]
      : [data.cut, "off this LLM bill"];

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: YELLOW, color: INK, fontFamily: "Dela" }}>
      <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
        {DOTS.map(({ x, y, r }) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={INK} fillOpacity="0.16" />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 64, top: 44, display: "flex", background: INK, color: YELLOW, fontSize: 32, padding: "2px 16px 9px" }}>
        Akiba
      </div>
      {swap && (
        <div style={{ position: "absolute", left: 60, top: 126, display: "flex", alignItems: "center", gap: 14 }}>
          {swap.before.slice(0, 2).map(({ model, gone }) => (
            <Tile key={model.id} model={model} state={data?.efficient ? "in" : gone ? "out" : "plain"} size={124} ring={INK} />
          ))}
          {!data?.efficient && <Arrow width={64} color={INK} />}
          {!data?.efficient &&
            swap.after.slice(0, 2).map((model) => <Tile key={model.id} model={model} state="in" size={124} ring={INK} />)}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          left: 54,
          top: 250,
          display: "flex",
          height: 220,
          alignItems: "center",
          fontSize: fit(big, 640, 214),
          lineHeight: 1,
          letterSpacing: -6,
        }}
      >
        {big}
      </div>
      <div style={{ position: "absolute", left: 62, top: 476, display: "flex", fontSize: 54, lineHeight: 1.1, letterSpacing: -1 }}>{tail}</div>
      {data && <Pass data={data} />}
    </div>
  );
}
