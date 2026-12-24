import { HERO } from "@/lib/copy";
import { CATALOG } from "@/lib/pricing/catalog";
import { BrandLogo } from "../model/ModelLogo";
import { LOGOS, type Brand } from "../model/logos";

const BRANDS = Object.keys(LOGOS) as Brand[];

export function HeroIntro() {
  const { before, marked, after } = HERO.headline;
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-[2.6rem] leading-[1.06] tracking-[-0.02em] text-balance sm:text-6xl xl:text-[4.25rem]">
        {before}{" "}
        <span className="highlight highlight-headline -mx-[0.08em] px-[0.08em] motion-safe:animate-[swipe_500ms_500ms_ease-out_both]">
          {marked}
        </span>{" "}
        {after}
      </h1>
      <p className="max-w-xl text-lg text-muted-foreground text-pretty">{HERO.subheadline}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ul className="flex -space-x-1.5">
          {BRANDS.map((brand) => (
            <li
              key={brand}
              title={LOGOS[brand].name}
              className="grid size-9 place-items-center rounded-full bg-white ring-2 ring-background"
            >
              <BrandLogo brand={brand} className="size-5" />
              <span className="sr-only">{LOGOS[brand].name}</span>
            </li>
          ))}
        </ul>
        <span className="text-sm font-medium">{CATALOG.length} models compared</span>
      </div>
    </div>
  );
}
