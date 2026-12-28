import { describe, expect, it } from "vitest";
import { fadeFor, type PhotoSample } from "./cover-fade";
import { CENTERED, type CoverFraming } from "./cover-framing";

const centered: CoverFraming = { desktop: CENTERED, mobile: CENTERED };

function photo(luminanceAt: (x: number, y: number) => number): PhotoSample {
  const width = 160;
  const height = 90;
  return {
    width,
    height,
    luminance: Float32Array.from({ length: width * height }, (_, i) =>
      luminanceAt((i % width) / width, Math.floor(i / width) / height),
    ),
  };
}

describe("fadeFor", () => {
  it("leaves a bright photo clean", () => {
    expect(
      fadeFor(
        photo(() => 0.8),
        centered,
      ),
    ).toEqual({
      desktop: { top: false, bottom: false },
      mobile: { top: false, bottom: false },
    });
  });

  it("fades both ends of a dark photo", () => {
    expect(
      fadeFor(
        photo(() => 0.02),
        centered,
      ),
    ).toEqual({
      desktop: { top: true, bottom: true },
      mobile: { top: true, bottom: true },
    });
  });

  it("fades only the end that is dark", () => {
    const darkBelow = photo((_, y) => (y > 0.6 ? 0.02 : 0.8));
    expect(fadeFor(darkBelow, centered).mobile).toEqual({
      top: false,
      bottom: true,
    });
  });

  it("ignores a dark area on the side away from the desktop tagline", () => {
    const darkRight = photo((x) => (x > 0.6 ? 0.02 : 0.8));
    expect(fadeFor(darkRight, centered).desktop.bottom).toBe(false);
  });

  it("judges each screen by the part of the photo it shows", () => {
    const darkLeft = photo((x) => (x < 0.5 ? 0.02 : 0.8));
    const fade = fadeFor(darkLeft, {
      desktop: CENTERED,
      mobile: { ...CENTERED, x: 100 },
    });
    expect(fade.desktop.bottom).toBe(true);
    expect(fade.mobile.bottom).toBe(false);
  });
});
