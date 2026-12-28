import Image from "next/image";
import Link from "next/link";

type HeroSectionProps = {
  coverImageUrl: string;
  coverFocusX: number;
  coverFocusY: number;
  heroTagline: string;
};

export function HeroSection({
  coverImageUrl,
  coverFocusX,
  coverFocusY,
  heroTagline,
}: HeroSectionProps) {
  return (
    <div className="bg-background w-full">
      <div className="relative h-[75vh] w-full overflow-hidden">
        <Image
          src={coverImageUrl}
          alt="Vero Miller pintando"
          fill
          priority
          className="object-cover"
          style={{ objectPosition: `${coverFocusX}% ${coverFocusY}%` }}
          // On a tall screen the 75vh height decides the scale, so a 16:9
          // image is drawn about 135vh wide, not 100vw.
          sizes="max(100vw, 135vh)"
        />
        {/* Keeps the dark nav and tagline readable over any uploaded photo. */}
        <div className="from-background/70 absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent" />
        <div className="from-background/90 via-background/60 absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t to-transparent" />
        <div className="absolute inset-x-6 bottom-6 flex flex-col items-center gap-3 text-center md:bottom-10 md:left-30 md:w-[37.5rem]">
          <p className="text-foreground text-center font-serif text-[1.75rem] leading-[2.125rem] font-bold md:text-4xl md:leading-[2.75rem]">
            {heroTagline}
          </p>
          <Link
            href="/galeria"
            className="text-primary hover:text-primary-hover text-lg font-medium"
          >
            Ver galería
            <span className="md:hidden"> →</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
