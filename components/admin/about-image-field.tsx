"use client";

import { AboutFramingDialog } from "@/components/admin/about-framing-dialog";
import { FramedImageField } from "@/components/admin/framed-image-field";
import { FramedPhoto } from "@/components/admin/framed-photo";
import { TOP, type Framing } from "@/lib/cover-framing";

export function AboutImageField({
  imageUrl,
  framing,
}: {
  imageUrl: string;
  framing: Framing;
}) {
  return (
    <FramedImageField
      imageUrl={imageUrl}
      changeLabel="Cambiar foto"
      savedMessage="Foto actualizada."
      preview={
        <div className="relative aspect-[420/480] w-[112px] overflow-hidden rounded-r-[13px] border border-[#e2d8ce]">
          <FramedPhoto imageUrl={imageUrl} framing={framing} />
        </div>
      }
      renderDialog={(props, isNew) => (
        <AboutFramingDialog {...props} initialFraming={isNew ? TOP : framing} />
      )}
    />
  );
}
