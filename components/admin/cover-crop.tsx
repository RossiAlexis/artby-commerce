import { CoverScrim } from "@/components/homepage/cover-scrim";
import type { Framing } from "@/lib/cover-framing";
import { cn } from "@/lib/utils";

/** The hero in miniature: the photo as framed, under the same fade and tagline. */
export function CoverCrop({
  imageUrl,
  framing,
  tagline,
  taglineClassName,
}: {
  imageUrl: string;
  framing: Framing;
  tagline?: string;
  taglineClassName?: string;
}) {
  const position = `${framing.x}% ${framing.y}%`;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- admin-only preview, also used for a local file that has no URL to optimize */}
      <img
        src={imageUrl}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover"
        style={{
          objectPosition: position,
          transformOrigin: position,
          scale: framing.zoom,
        }}
      />
      <CoverScrim />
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
