"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  uploadSiteSettingsImageAction,
  type SiteSettingsImageField,
} from "@/app/actions/admin-site-settings";
import { Button } from "@/components/ui/button";
import { shrinkAndUpload } from "@/lib/images/shrink-image";
import { IMAGE_ACCEPT } from "@/lib/images/upload-limits";

export function SiteSettingsImageUpload({
  field,
  preview,
  changeLabel,
  onUploaded,
}: {
  field: SiteSettingsImageField;
  preview: React.ReactNode;
  changeLabel: string;
  onUploaded?: () => void;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [, startTransition] = useTransition();

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setIsUploading(true);
    startTransition(async () => {
      const result = await shrinkAndUpload(file, (formData) =>
        uploadSiteSettingsImageAction(field, formData),
      );
      setIsUploading(false);
      if (!result.success) {
        setError(result.error);
        return;
      }
      onUploaded?.();
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:gap-4">
      {preview}
      <div className="flex flex-col items-start gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="border-primary text-primary hover:bg-primary/5"
        >
          {isUploading ? "Subiendo…" : changeLabel}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="hidden"
          onChange={handleFileChange}
        />
        {error && <p className="text-destructive text-xs">{error}</p>}
      </div>
    </div>
  );
}
