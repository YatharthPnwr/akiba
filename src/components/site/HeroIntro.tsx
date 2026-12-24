import { HERO } from "@/lib/copy";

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
    </div>
  );
}
