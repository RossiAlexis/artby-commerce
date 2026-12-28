import { MAX_IMAGE_EDGE, MAX_UPLOAD_BYTES } from "./upload-limits";

const JPEG_QUALITIES = [0.9, 0.8, 0.65, 0.5];

/**
 * Runs in the browser, before the upload, because a camera photo is usually
 * larger than the request size the server accepts. Decoding also applies the
 * photo's EXIF rotation, so what is stored is always upright.
 */
export async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height),
  );
  if (scale === 1 && file.size <= MAX_UPLOAD_BYTES) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  // JPEG has no transparency; without this, transparent areas turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of JPEG_QUALITIES) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      return new File([blob], file.name, { type: "image/jpeg" });
    }
  }
  throw new Error("The image is still too large after shrinking.");
}

export const UNREADABLE_IMAGE =
  "No pudimos leer esa imagen. Probá con un JPG o PNG.";

type UploadFailure = { success: false; error: string };

/**
 * Shrinks, then uploads. Never rejects: an unreadable photo, a lost
 * connection, or a rejected request becomes a message next to the field.
 */
export async function shrinkAndUpload<Result extends { success: true }>(
  file: File,
  upload: (formData: FormData) => Promise<Result | UploadFailure>,
): Promise<Result | UploadFailure> {
  let image: File;
  try {
    image = await shrinkImage(file);
  } catch {
    return { success: false, error: UNREADABLE_IMAGE };
  }

  const formData = new FormData();
  formData.set("file", image);
  try {
    return await upload(formData);
  } catch {
    return {
      success: false,
      error:
        "No se pudo subir la imagen. Revisá tu conexión e intentá de nuevo.",
    };
  }
}
