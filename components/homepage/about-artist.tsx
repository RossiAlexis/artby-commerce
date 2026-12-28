import Image from "next/image";
import { framingStyle, type Framing } from "@/lib/cover-framing";

type AboutArtistProps = {
  aboutImageUrl: string;
  framing: Framing;
  aboutTitle: string;
  aboutDescription: string;
};

export function AboutArtist({
  aboutImageUrl,
  framing,
  aboutTitle,
  aboutDescription,
}: AboutArtistProps) {
  return (
    <section id="sobre-vero" className="px-6 pb-16 md:px-10">
      <div className="bg-card border-border grid overflow-hidden rounded-tr-3xl rounded-br-3xl border md:grid-cols-[minmax(0,420px)_1fr]">
        <div className="border-primary relative aspect-[420/480] w-full overflow-hidden rounded-tr-[50px] rounded-br-[50px] border-2 md:aspect-auto md:h-[480px] md:w-auto">
          <Image
            src={aboutImageUrl}
            alt={aboutTitle}
            // A landscape photo is drawn wider than its 420 × 480 frame.
            sizes={`(min-width: 768px) ${Math.round(640 * framing.zoom)}px, ${Math.round(150 * framing.zoom)}vw`}
            fill
            priority
            className="object-cover"
            style={framingStyle(framing)}
          />
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-4 p-8 md:pr-21 md:pl-16">
          <h2 className="font-serif text-2xl font-semibold">{aboutTitle}</h2>
          <p className="text-muted-foreground text-base whitespace-pre-line">
            {aboutDescription}
          </p>
        </div>
      </div>
    </section>
  );
}
