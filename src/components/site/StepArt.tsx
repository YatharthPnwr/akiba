import type { LeverKey } from "@/lib/engine/types";
import type { ModelPrice } from "@/lib/pricing/catalog";
import { LOGOS } from "../model/logos";
import { brandOf } from "../model/ModelLogo";

type TileModel = Pick<ModelPrice, "id" | "provider">;

interface StepArtProps {
  step: LeverKey | "today";
  /** Today's model, the one that replaces it, and the small one for easy requests. */
  models: { today: TileModel; main: TileModel; small: TileModel };
}

/** ModelTile again, but as part of a bigger SVG drawing. */
function Tile({ model, x, y, size, state = "plain" }: { model: TileModel; x: number; y: number; size: number; state?: "plain" | "out" | "in" }) {
  const pad = size * 0.2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={size}
        height={size}
        rx={size * 0.22}
        fill="#fff"
        stroke={state === "in" ? "var(--accent)" : "rgb(20 23 31 / 0.18)"}
        strokeWidth={state === "in" ? 3.5 : 1}
      />
      <g
        transform={`translate(${pad} ${pad}) scale(${(size - 2 * pad) / 24})`}
        fillRule="evenodd"
        className={state === "out" ? "opacity-45 grayscale" : undefined}
      >
        {LOGOS[brandOf(model)].paths.map(({ d, fill }) => (
          <path key={d} d={d} fill={fill} />
        ))}
      </g>
      {state === "out" && (
        <path
          d={`M${size * 0.08} ${size * 0.92}Q${size * 0.46} ${size * 0.6} ${size * 0.92} ${size * 0.08}`}
          fill="none"
          stroke="#d93a3f"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** A sheet of paper with a few lines of text on it. */
function Sheet({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect width="34" height="44" rx="4" fill="#fff" stroke="rgb(20 23 31 / 0.25)" />
      <path d="M7 11h20M7 18h20M7 25h20M7 32h12" stroke="#14171f" strokeOpacity=".35" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

const DOT = { r: 4.2, stroke: "#14171f", strokeOpacity: 0.7, strokeWidth: 1 };

function Drawing({ step, models }: StepArtProps) {
  switch (step) {
    case "today":
      return (
        <>
          <Sheet x={22} y={40} turn={-12} />
          <Sheet x={104} y={33} turn={12} />
          <Tile model={models.today} x={51} y={31} size={58} />
        </>
      );
    case "downgrade":
      return (
        <>
          <Tile model={models.today} x={12} y={37} size={46} state="out" />
          <path d="M68 60h17M79 53.500l7 6.5-7 6.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <Tile model={models.main} x={96} y={34} size={52} state="in" />
        </>
      );
    case "routing":
      return (
        <>
          <path d="M12 60h18C62 60 62 29 94 29M30 60C62 60 62 86 90 86" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="2.5" />
          {/* Three easy requests in ten go up to the small model, the rest go down. */}
          {[[48, 51.5], [62, 41], [78, 31.5]].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} fill="var(--accent)" {...DOT} />
          ))}
          {[[14, 60], [26, 60], [40, 62], [51, 68], [61, 75], [72, 82], [83, 85.5]].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} fill="currentColor" r="4.2" />
          ))}
          <Tile model={models.small} x={96} y={13} size={32} state="in" />
          <Tile model={models.main} x={96} y={60} size={50} />
        </>
      );
    case "caching":
      return (
        <>
          {[24, 51, 78].map((y, i) => (
            <g key={y}>
              <rect x="17" y={y} width="126" height="20" rx="5" fill="#fff" stroke="rgb(20 23 31 / 0.25)" />
              {/* The instructions are paid in full once. After that they are nearly free. */}
              <rect x="21" y={y + 4} width="74" height="12" rx="3" fill={i === 0 ? "#14171f" : "url(#step-art-hatch)"} />
              <rect x="99" y={y + 4} width="40" height="12" rx="3" fill="#14171f" fillOpacity=".45" />
            </g>
          ))}
        </>
      );
    case "batch":
      return (
        <>
          <rect x="17" y="18" width="126" height="84" rx="14" fill="#14171f" stroke="rgb(255 255 255 / 0.14)" />
          <path d="M112 53a19 19 0 11-21-26 15 15 0 0021 26z" fill="#ffd91a" />
          <path d="M40 34v6M37 37h6M62 46v4M60 48h4M128 30v4M126 32h4" stroke="#fff" strokeOpacity=".6" strokeWidth="1.8" strokeLinecap="round" />
          {[28, 55, 82, 109].map((x) => (
            <g key={x}>
              <rect x={x} y="70" width="23" height="21" rx="3" fill="#fff" />
              <path d={`M${x + 5} 77h13M${x + 5} 83h8`} stroke="#14171f" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
        </>
      );
    case "commit":
      return (
        <g transform="rotate(-9 80 60)">
          <path d="M31 60C20 48 14 36 20 14" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 60L42 33h96a6 6 0 016 6v42a6 6 0 01-6 6H42z" fill="#ffd91a" />
          <circle cx="37" cy="60" r="4.5" fill="#14171f" />
          <text x="93" y="70" textAnchor="middle" fill="#14171f" className="font-display text-[27px]">
            −20%
          </text>
        </g>
      );
  }
}

/** One step of "How it works" as a drawing. Decorative: the caption says the same. */
export function StepArt(props: StepArtProps) {
  return (
    <svg aria-hidden viewBox="0 0 160 120" className="h-auto w-full">
      {props.step === "caching" && (
        <defs>
          <pattern id="step-art-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#ffd91a" />
            <rect width="1.4" height="6" fill="#14171f" />
          </pattern>
        </defs>
      )}
      <Drawing {...props} />
    </svg>
  );
}
