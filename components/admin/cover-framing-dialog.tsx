"use client";

import { useState, useTransition } from "react";
import { CoverFrame } from "@/components/admin/cover-frame";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CoverFraming, Framing } from "@/lib/cover-framing";

export function CoverFramingDialog({
  imageUrl,
  tagline,
  initialFraming,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  imageUrl: string;
  tagline: string;
  initialFraming: CoverFraming;
  confirmLabel: string;
  /** Resolves to an error message, or null once saved. */
  onConfirm: (framing: CoverFraming) => Promise<string | null>;
  onClose: () => void;
}) {
  const [framing, setFraming] = useState(initialFraming);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function change(screen: keyof CoverFraming) {
    return (update: (current: Framing) => Framing) =>
      setFraming((current) => ({
        ...current,
        [screen]: update(current[screen]),
      }));
  }

  function handleConfirm() {
    setError(null);
    startSaving(async () => {
      const failure = await onConfirm(framing);
      if (failure) setError(failure);
      else onClose();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92dvh] gap-5 overflow-y-auto rounded-[8px] p-6 sm:max-w-[720px]"
      >
        <DialogHeader>
          <DialogTitle className="text-[18px] font-semibold text-[#1c1917]">
            Elegí qué parte se ve
          </DialogTitle>
          <DialogDescription className="text-[14px] text-[#7c756f]">
            Arrastrá la imagen dentro de cada recuadro y usá la barra para
            acercarla.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <CoverFrame
              label="Computadora"
              className="aspect-[1440/675] w-full"
              imageUrl={imageUrl}
              tagline={tagline}
              taglineClassName="left-[8%] w-[42%]"
              framing={framing.desktop}
              onChange={change("desktop")}
            />
          </div>
          <div className="w-40 shrink-0 self-center sm:self-start">
            <CoverFrame
              label="Celular"
              className="aspect-[390/633] w-full"
              imageUrl={imageUrl}
              tagline={tagline}
              taglineClassName="inset-x-2"
              framing={framing.mobile}
              onChange={change("mobile")}
            />
          </div>
        </div>
        {error && <p className="text-destructive text-[14px]">{error}</p>}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button type="button" disabled={isSaving} onClick={handleConfirm}>
            {isSaving ? "Guardando…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
