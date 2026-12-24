import type { ModelPrice } from "@/lib/pricing/catalog";
import { LOGOS, type Brand } from "./logos";

/** Whose logo to show: the company that made the model. Groq only runs other companies' models. */
export function brandOf(model: Pick<ModelPrice, "id" | "provider">): Brand {
  if (model.provider !== "groq") return model.provider;
  return model.id.includes("qwen") ? "qwen" : "openai";
}

/** Decorative: always put the model's name next to it, visibly or for screen readers. */
export function BrandLogo({ brand, mono = false, className = "size-6" }: { brand: Brand; mono?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fillRule="evenodd" className={className}>
      {LOGOS[brand].paths.map(({ d, fill }) => (
        <path key={d} d={d} fill={mono ? "currentColor" : fill} />
      ))}
    </svg>
  );
}

type TileState = "plain" | "out" | "in" | "keep";

const TILE = {
  sm: "size-9 rounded-[10px]",
  md: "size-[4.75rem] rounded-2xl sm:size-[5.5rem]",
  /** Fixed sizes, for the receipt. */
  lg: "size-[4.5rem] rounded-2xl",
  fork: "size-14 rounded-xl",
  /** The shared report's poster. */
  xl: "size-28 rounded-[1.6rem] lg:size-36 lg:rounded-[2rem]",
};
const LOGO = { sm: "size-5", md: "size-10 sm:size-12", lg: "size-10", fork: "size-8", xl: "size-16 lg:size-20" };
const STATE: Record<TileState, string> = {
  plain: "ring-1 ring-black/10",
  out: "ring-1 ring-black/10",
  in: "ring-[3px] ring-accent shadow-[0_10px_24px_-10px_rgb(20_23_31/0.45)]",
  keep: "ring-2 ring-[#14171f]/70",
};

/** A model as a product on a shelf: its maker's logo on a white tile, crossed out when it goes. */
export function ModelTile({
  model,
  state = "plain",
  size = "md",
  mono = false,
  strike,
}: {
  model: Pick<ModelPrice, "id" | "provider">;
  state?: TileState;
  size?: keyof typeof TILE;
  mono?: boolean;
  /** Animation class for the red line, if it should be drawn rather than just be there. */
  strike?: string;
}) {
  return (
    <span
      aria-hidden
      className={`relative inline-grid shrink-0 place-items-center bg-white text-[#14171f] ${TILE[size]} ${STATE[state]}`}
    >
      <BrandLogo
        brand={brandOf(model)}
        mono={mono}
        className={`${LOGO[size]} ${state === "out" ? "opacity-45 grayscale" : ""}`}
      />
      {state === "out" && (
        <svg viewBox="0 0 100 100" className="absolute -inset-[7%] size-[114%]">
          <path
            d="M13 84 Q46 58 87 15"
            pathLength={1}
            fill="none"
            stroke="#d93a3f"
            strokeWidth={size === "sm" ? 10 : 8}
            strokeLinecap="round"
            strokeDasharray="1 1"
            className={strike}
          />
        </svg>
      )}
      {(state === "in" || state === "keep") && size !== "sm" && (
        <svg viewBox="0 0 24 24" className="absolute -top-2.5 -right-2.5 size-7">
          {/* The thin outline keeps the tick visible on a dark card. */}
          <circle cx="12" cy="12" r="11" fill="#14171f" stroke="#ffd91a" strokeOpacity=".8" />
          <path
            d="M7 12.5l3.4 3.4L17 9"
            fill="none"
            stroke="#ffd91a"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}
