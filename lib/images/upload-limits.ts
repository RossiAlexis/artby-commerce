/** Vercel rejects Function request bodies over 4.5 MB; this leaves room for the multipart envelope. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 2880;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(",");

/** Returns the message to show the admin, or null when the file can be stored. */
export function imageUploadError(file: File) {
  if (!IMAGE_TYPES.includes(file.type)) {
    return "La imagen tiene que ser JPG, PNG o WebP.";
  }
  if (file.size > MAX_UPLOAD_BYTES) return "La imagen es demasiado pesada.";
  return null;
}
