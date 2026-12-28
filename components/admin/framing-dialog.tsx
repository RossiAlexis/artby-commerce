"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** The window around the frames: instructions, errors, cancel and confirm. */
export function FramingDialog({
  description,
  confirmLabel,
  isReady = true,
  onConfirm,
  onClose,
  className,
  children,
}: {
  description: string;
  confirmLabel: string;
  isReady?: boolean;
  /** Resolves to an error message, or null once saved. */
  onConfirm: () => Promise<string | null>;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function handleConfirm() {
    setError(null);
    startSaving(async () => {
      const failure = await onConfirm();
      if (failure) setError(failure);
      else onClose();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "max-h-[92dvh] gap-5 overflow-y-auto rounded-[8px] p-6",
          className,
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-[18px] font-semibold text-[#1c1917]">
            Elegí qué parte se ve
          </DialogTitle>
          <DialogDescription className="text-[14px] text-[#7c756f]">
            {description}
          </DialogDescription>
        </DialogHeader>
        {children}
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
          <Button
            type="button"
            disabled={isSaving || !isReady}
            onClick={handleConfirm}
          >
            {isSaving ? "Guardando…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
