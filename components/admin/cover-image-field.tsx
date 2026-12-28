"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  updateCoverFramingAction,
  uploadSiteSettingsImageAction,
} from "@/app/actions/admin-site-settings";
import { CoverCrop } from "@/components/admin/cover-crop";
import { CoverFramingDialog } from "@/components/admin/cover-framing-dialog";
import { Button } from "@/components/ui/button";
import { CENTERED, type CoverFraming } from "@/lib/cover-framing";
import {
  shrinkAndUpload,
  shrinkImage,
  UNREADABLE_IMAGE,
} from "@/lib/images/shrink-image";
import { IMAGE_ACCEPT } from "@/lib/images/upload-limits";

/** What the dialog is framing: the published cover, or a photo not uploaded yet. */
type Editing = { kind: "current" } | { kind: "new"; file: File; url: string };

export function CoverImageField({
  imageUrl,
  framing,
  tagline,
}: {
  imageUrl: string;
  framing: CoverFraming;
  tagline: string;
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

  async function save(target: Editing, next: CoverFraming) {
    const result =
      target.kind === "new"
        ? await shrinkAndUpload(target.file, (formData) =>
            uploadSiteSettingsImageAction("cover", formData, next),
          )
        : await updateCoverFramingAction(next).catch(() => ({
            success: false as const,
            error: "No se pudo guardar. Revisá tu conexión e intentá de nuevo.",
          }));
    if (!result.success) return result.error;
    toast.success("Portada actualizada.");
    router.refresh();
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-4">
        <div className="relative aspect-[1440/675] w-60 overflow-hidden border border-[#e2d8ce]">
          <CoverCrop imageUrl={imageUrl} framing={framing.desktop} />
        </div>
        <div className="relative aspect-[390/633] w-[70px] overflow-hidden border border-[#e2d8ce]">
          <CoverCrop imageUrl={imageUrl} framing={framing.mobile} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isReading}
          onClick={() => fileInputRef.current?.click()}
          className="border-primary text-primary hover:bg-primary/5"
        >
          {isReading ? "Abriendo…" : "Cambiar imagen"}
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
      {editing && (
        <CoverFramingDialog
          imageUrl={editing.kind === "new" ? editing.url : imageUrl}
          tagline={tagline}
          initialFraming={
            editing.kind === "new"
              ? { desktop: CENTERED, mobile: CENTERED }
              : framing
          }
          confirmLabel={
            editing.kind === "new" ? "Usar esta imagen" : "Guardar encuadre"
          }
          onConfirm={(next) => save(editing, next)}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
