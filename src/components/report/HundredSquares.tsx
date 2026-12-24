/** Today's bill as a hundred squares: ink ones are still paid, yellow ones aren't. */
export function HundredSquares({ saved }: { saved: number }) {
  const gone = Math.min(100, Math.max(0, Math.round(saved * 100)));
  const kept = 100 - gone;

  return (
    <div className="flex flex-1 flex-col justify-between gap-6">
      <div
        role="img"
        aria-label={`Of every $100 on today's bill, $${gone} is saved and $${kept} is still paid.`}
        className="mx-auto grid w-full max-w-80 grid-cols-10 gap-1 sm:gap-1.5"
      >
        {Array.from({ length: 100 }, (_, i) => (
          <span key={i} className={`aspect-square rounded-[4px] ${i < gone ? "bg-accent ring-1 ring-[#14171f]/25 ring-inset" : "bg-foreground"}`} />
        ))}
      </div>
      <dl className="flex justify-between gap-4">
        <div className="flex flex-col-reverse">
          <dt className="text-sm text-muted-foreground">gone</dt>
          <dd>
            <span className="highlight px-1.5 font-display text-3xl leading-none">${gone}</span>
          </dd>
        </div>
        <div className="flex flex-col-reverse items-end">
          <dt className="text-sm text-muted-foreground">still paid</dt>
          <dd className="font-display text-3xl leading-none">${kept}</dd>
        </div>
      </dl>
    </div>
  );
}
