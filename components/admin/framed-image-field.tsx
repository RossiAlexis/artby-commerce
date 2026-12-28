"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  updateImageFramingAction,
  uploadSiteSettingsImageAction,
} from "@/app/actions/admin-site-settings";
import { Button } from "@/components/ui/button";
import type { ImagePlacement } from "@/lib/image-placement";
import {
  shrinkAndUpload,
  shrinkImage,
  UNREADABLE_IMAGE,
} from "@/lib/images/shrink-image";
import { IMAGE_ACCEPT } from "@/lib/images/upload-limits";

/** What the dialog is framing: the published photo, or one not uploaded yet. */
type Editing = { kind: "current" } | { kind: "new"; file: File; url: string };

export type FramingDialogProps = {
  imageUrl: string;
  confirmLabel: string;
  /** Resolves to an error message, or null once saved. */
  onConfirm: (placement: ImagePlacement) => Promise<string | null>;
  onClose: () => void;
};

/** Picks a photo and frames it; nothing is uploaded until the admin confirms. */
export function FramedImageField({
  imageUrl,
  preview,
  changeLabel,
  savedMessage,
  renderDialog,
}: {
  imageUrl: string;
  preview: React.ReactNode;
  changeLabel: string;
  savedMessage: string;
  renderDialog: (props: FramingDialogProps, isNew: boolean) => React.ReactNode;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;

    setError(null);
    setIsReading(true);
    try {
      const file = await shrinkImage(picked);
      setEditing({ kind: "new", file, url: URL.createObjectURL(file) });
    } catch {
      setError(UNREADABLE_IMAGE);
    } finally {
      setIsReading(false);
    }
  }

  function closeDialog() {
    if (editing?.kind === "new") URL.revokeObjectURL(editing.url);
    setEditing(null);
  }

  async function save(target: Editing, placement: ImagePlacement) {
    const result =
      target.kind === "new"
        ? await shrinkAndUpload(target.file, (formData) =>
            uploadSiteSettingsImageAction(placement, formData),
          )
        : await updateImageFramingAction(placement).catch(() => ({
            success: false as const,
            error: "No se pudo guardar. Revisá tu conexión e intentá de nuevo.",
          }));
    if (!result.success) return result.error;
    toast.success(savedMessage);
    router.refresh();
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {preview}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isReading}
          onClick={() => fileInputRef.current?.click()}
          className="border-primary text-primary hover:bg-primary/5"
        >
          {isReading ? "Abriendo…" : changeLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setEditing({ kind: "current" })}
        >
          Ajustar encuadre
        </Button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="hidden"
        onChange={handleFileChange}
      />
      {error && <p className="text-destructive text-xs">{error}</p>}
      {editing &&
        renderDialog(
          {
            imageUrl: editing.kind === "new" ? editing.url : imageUrl,
            confirmLabel:
              editing.kind === "new" ? "Usar esta imagen" : "Guardar encuadre",
            onConfirm: (placement) => save(editing, placement),
            onClose: closeDialog,
          },
          editing.kind === "new",
        )}
    </div>
  );
}
