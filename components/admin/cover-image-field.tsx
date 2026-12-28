"use client";

import { CoverFramingDialog } from "@/components/admin/cover-framing-dialog";
import { CoverOverlay } from "@/components/admin/cover-overlay";
import { FramedImageField } from "@/components/admin/framed-image-field";
import { FramedPhoto } from "@/components/admin/framed-photo";
import { useHeroShape } from "@/hooks/use-hero-shape";
import type { CoverFade } from "@/lib/cover-fade";
import { CENTERED, type CoverFraming } from "@/lib/cover-framing";

export function CoverImageField({
  imageUrl,
  framing,
  fade,
  tagline,
}: {
  imageUrl: string;
  framing: CoverFraming;
  fade: CoverFade;
  tagline: string;
}) {
  const shape = useHeroShape();
  return (
    <FramedImageField
      imageUrl={imageUrl}
      changeLabel="Cambiar imagen"
      savedMessage="Portada actualizada."
      preview={
        <div className="flex items-end gap-4">
          <div
            className="relative w-60 overflow-hidden border border-[#e2d8ce]"
            style={{ aspectRatio: shape.desktop }}
          >
            <FramedPhoto imageUrl={imageUrl} framing={framing.desktop} />
            <CoverOverlay fade={fade.desktop} />
          </div>
          <div
            className="relative w-[70px] overflow-hidden border border-[#e2d8ce]"
            style={{ aspectRatio: shape.mobile }}
          >
            <FramedPhoto imageUrl={imageUrl} framing={framing.mobile} />
            <CoverOverlay fade={fade.mobile} />
          </div>
        </div>
      }
      renderDialog={(props, isNew) => (
        <CoverFramingDialog
          {...props}
          sampleUrl={
            isNew
              ? props.imageUrl
              : `/_next/image?url=${encodeURIComponent(imageUrl)}&w=640&q=75`
          }
          tagline={tagline}
          initialFraming={
            isNew ? { desktop: CENTERED, mobile: CENTERED } : framing
          }
        />
      )}
    />
  );
}
