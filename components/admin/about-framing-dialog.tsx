"use client";

import { useState } from "react";
import type { FramingDialogProps } from "@/components/admin/framed-image-field";
import { FramingDialog } from "@/components/admin/framing-dialog";
import { PhotoFrame } from "@/components/admin/photo-frame";
import type { Framing } from "@/lib/cover-framing";

/** One frame is enough: the section shows the same shape on every screen. */
export function AboutFramingDialog({
  imageUrl,
  initialFraming,
  confirmLabel,
  onConfirm,
  onClose,
}: FramingDialogProps & { initialFraming: Framing }) {
  const [framing, setFraming] = useState(initialFraming);

  return (
    <FramingDialog
      description="Arrastrá la foto dentro del recuadro y usá la barra para acercarla."
      confirmLabel={confirmLabel}
      onConfirm={() => onConfirm({ field: "about", framing })}
      onClose={onClose}
      className="sm:max-w-[400px]"
    >
      <div className="w-60 self-center justify-self-center">
        <PhotoFrame
          label="Computadora y celular"
          shape={420 / 480}
          className="rounded-l-none rounded-r-[28px]"
          imageUrl={imageUrl}
          framing={framing}
          onChange={setFraming}
        />
      </div>
    </FramingDialog>
  );
}
