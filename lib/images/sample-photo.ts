import type { PhotoSample } from "@/lib/cover-fade";

const SAMPLE_EDGE = 160;

const linear = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

/** Reads a photo's brightness in the browser. The URL must be same-origin, or the canvas refuses. */
export async function samplePhoto(url: string): Promise<PhotoSample> {
  const image = new Image();
  image.src = url;
  await image.decode();

  const scale = Math.min(
    1,
    SAMPLE_EDGE / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  // Transparent areas show the light page behind them.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const { data } = context.getImageData(0, 0, width, height);
  const luminance = new Float32Array(width * height);
  for (let i = 0; i < luminance.length; i++) {
    luminance[i] =
      0.2126 * linear(data[i * 4]) +
      0.7152 * linear(data[i * 4 + 1]) +
      0.0722 * linear(data[i * 4 + 2]);
  }
  return { width, height, luminance };
}
