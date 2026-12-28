"use client";

import { useEffect, useState } from "react";
import { CoverOverlay } from "@/components/admin/cover-overlay";
import type { FramingDialogProps } from "@/components/admin/framed-image-field";
import { FramingDialog } from "@/components/admin/framing-dialog";
import { PhotoFrame } from "@/components/admin/photo-frame";
import { useHeroShape } from "@/hooks/use-hero-shape";
import {
  fadeFor,
  FULL_FADE,
  NO_FADE,
  type PhotoSample,
} from "@/lib/cover-fade";
import type { CoverFraming, Framing } from "@/lib/cover-framing";
import { samplePhoto } from "@/lib/images/sample-photo";

export function CoverFramingDialog({
  imageUrl,
  sampleUrl,
  tagline,
  initialFraming,
  confirmLabel,
  onConfirm,
  onClose,
}: FramingDialogProps & {
  /** The same photo from this origin, so its brightness can be read. */
  sampleUrl: string;
  tagline: string;
  initialFraming: CoverFraming;
}) {
  const shape = useHeroShape();
  const [framing, setFraming] = useState(initialFraming);
  const [sample, setSample] = useState<PhotoSample | "loading" | "failed">(
    "loading",
  );

  useEffect(() => {
    let isCurrent = true;
    samplePhoto(sampleUrl).then(
      (photo) => isCurrent && setSample(photo),
      () => isCurrent && setSample("failed"),
    );
    return () => {
      isCurrent = false;
    };
  }, [sampleUrl]);

  function currentFade() {
    if (sample === "loading") return NO_FADE;
    // Unknown brightness: readable text matters more than a clean photo.
    if (sample === "failed") return FULL_FADE;
    return fadeFor(sample, framing);
  }
  const fade = currentFade();

  function change(screen: keyof CoverFraming) {
    return (update: (current: Framing) => Framing) =>
      setFraming((current) => ({
        ...current,
        [screen]: update(current[screen]),
      }));
  }

  return (
    <FramingDialog
      description="Arrastrá la imagen dentro de cada recuadro y usá la barra para acercarla. Lo ves con la forma de tu pantalla; en otras, los bordes pueden cortarse un poco distinto."
      confirmLabel={confirmLabel}
      isReady={sample !== "loading"}
      onConfirm={() => onConfirm({ field: "cover", framing, fade })}
      onClose={onClose}
      className="sm:max-w-[720px]"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <PhotoFrame
            label="Computadora"
            shape={shape.desktop}
            imageUrl={imageUrl}
            framing={framing.desktop}
            onChange={change("desktop")}
          >
            <CoverOverlay
              fade={fade.desktop}
              tagline={tagline}
              taglineClassName="left-[8%] w-[42%]"
            />
          </PhotoFrame>
        </div>
        <div className="w-40 shrink-0 self-center sm:self-start">
          <PhotoFrame
            label="Celular"
            shape={shape.mobile}
            imageUrl={imageUrl}
            framing={framing.mobile}
            onChange={change("mobile")}
          >
            <CoverOverlay
              fade={fade.mobile}
              tagline={tagline}
              taglineClassName="inset-x-2"
            />
          </PhotoFrame>
        </div>
      </div>
    </FramingDialog>
  );
}
