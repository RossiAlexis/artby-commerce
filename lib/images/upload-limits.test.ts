import { describe, expect, it } from "vitest";
import { imageUploadError, MAX_UPLOAD_BYTES } from "./upload-limits";

function file(bytes: number, type: string) {
  return new File([new Uint8Array(bytes)], "foto", { type });
}

describe("imageUploadError", () => {
  it("accepts an image at the size limit", () => {
    expect(imageUploadError(file(MAX_UPLOAD_BYTES, "image/jpeg"))).toBeNull();
  });

  it("rejects an image over the size limit", () => {
    expect(imageUploadError(file(MAX_UPLOAD_BYTES + 1, "image/jpeg"))).toMatch(
      /pesada/,
    );
  });

  it("rejects other file types", () => {
    expect(imageUploadError(file(10, "application/pdf"))).toMatch(/JPG/);
  });
});
