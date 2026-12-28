/** Keeps the dark nav and tagline readable over any uploaded photo. */
export function CoverScrim() {
  return (
    <>
      <div className="from-background/70 pointer-events-none absolute inset-x-0 top-0 h-[14%] bg-linear-to-b to-transparent" />
      <div className="from-background/90 via-background/60 pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t to-transparent" />
    </>
  );
}
