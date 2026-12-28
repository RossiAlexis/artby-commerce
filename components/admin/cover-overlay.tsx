import { CoverScrim } from "@/components/homepage/cover-scrim";
import type { ScreenFade } from "@/lib/cover-fade";
import { cn } from "@/lib/utils";

/** What the hero draws over the cover, in miniature. */
export function CoverOverlay({
  fade,
  tagline,
  taglineClassName,
}: {
  fade: ScreenFade;
  tagline?: string;
  taglineClassName?: string;
}) {
  return (
    <>
      <CoverScrim
        topClassName={fade.top ? "" : "hidden"}
        bottomClassName={fade.bottom ? "" : "hidden"}
      />
      <p
        className={cn(
          "text-foreground pointer-events-none absolute bottom-[8%] line-clamp-3 text-center font-serif text-[11px] leading-tight font-bold",
          taglineClassName,
        )}
      >
        {tagline}
      </p>
    </>
  );
}
