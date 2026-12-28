import Image from "next/image";
import Link from "next/link";
import { CoverScrim } from "@/components/homepage/cover-scrim";
import type { CoverFade } from "@/lib/cover-fade";
import type { CoverFraming } from "@/lib/cover-framing";

type HeroSectionProps = {
  coverImageUrl: string;
  framing: CoverFraming;
  fade: CoverFade;
  heroTagline: string;
};

function visibleWhen(onMobile: boolean, onDesktop: boolean) {
  return `${onMobile ? "block" : "hidden"} ${onDesktop ? "md:block" : "md:hidden"}`;
}

export function HeroSection({
  coverImageUrl,
  framing,
  fade,
  heroTagline,
}: HeroSectionProps) {
  const { desktop, mobile } = framing;
  const framingVariables = {
    "--cover-position": `${mobile.x}% ${mobile.y}%`,
    "--cover-zoom": mobile.zoom,
    "--cover-position-md": `${desktop.x}% ${desktop.y}%`,
    "--cover-zoom-md": desktop.zoom,
  } as React.CSSProperties;

  return (
    <div className="bg-background w-full">
      {/* Same shapes as the previews in CoverFramingDialog, so the admin sees the
          crop visitors get. Capped so the tagline stays on a very wide or short
          screen; 2.3rem is the announcement bar. */}
      <div className="relative aspect-[390/633] max-h-[calc(100vh-2.3rem)] w-full overflow-hidden md:aspect-[1440/675]">
        <Image
          src={coverImageUrl}
          alt="Vero Miller pintando"
          fill
          priority
          className="origin-(--cover-position) scale-(--cover-zoom) object-cover object-(--cover-position) md:origin-(--cover-position-md) md:scale-(--cover-zoom-md) md:object-(--cover-position-md)"
          style={framingVariables}
          // A 16:9 photo filling the tall phone shape is drawn 289vw wide.
          sizes={`(min-width: 768px) ${Math.round(100 * desktop.zoom)}vw, ${Math.round(289 * mobile.zoom)}vw`}
        />
        <CoverScrim
          topClassName={visibleWhen(fade.mobile.top, fade.desktop.top)}
          bottomClassName={visibleWhen(fade.mobile.bottom, fade.desktop.bottom)}
        />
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
