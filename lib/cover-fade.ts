import z from "zod";
import type { CoverFraming, Framing } from "./cover-framing";

const screenFadeSchema = z.object({ top: z.boolean(), bottom: z.boolean() });

/** Which ends of the hero need a light fade for the dark text to be readable. */
export const coverFadeSchema = z.object({
  desktop: screenFadeSchema,
  mobile: screenFadeSchema,
});

export type ScreenFade = z.infer<typeof screenFadeSchema>;
export type CoverFade = z.infer<typeof coverFadeSchema>;

export const NO_FADE: CoverFade = {
  desktop: { top: false, bottom: false },
  mobile: { top: false, bottom: false },
};
export const FULL_FADE: CoverFade = {
  desktop: { top: true, bottom: true },
  mobile: { top: true, bottom: true },
};

/** A small copy of a photo: relative luminance (0 black, 1 white) per pixel, row by row. */
export type PhotoSample = {
  width: number;
  height: number;
  luminance: Float32Array;
};

/** Fractions of the hero, from its left and top edges. */
type Region = { left: number; top: number; right: number; bottom: number };

// Typical hero sizes and where the text sits in them.
const SCREENS: Record<
  keyof CoverFraming,
  { width: number; height: number; menu: Region; tagline: Region }
> = {
  desktop: {
    width: 1440,
    height: 675,
    menu: { left: 0, top: 0, right: 1, bottom: 0.12 },
    tagline: { left: 0.08, top: 0.72, right: 0.5, bottom: 1 },
  },
  mobile: {
    width: 390,
    height: 633,
    menu: { left: 0, top: 0, right: 1, bottom: 0.12 },
    tagline: { left: 0.05, top: 0.72, right: 0.95, bottom: 1 },
  },
};

// The darkest background each text can sit on, from the WCAG contrast formula:
// 4.5:1 for the near-black menu, 3:1 for the brown "Ver galería" link.
const MENU_MIN_LUMINANCE = 0.2;
const TAGLINE_MIN_LUMINANCE = 0.4;

/** The luminance that a quarter of the region is darker than, so a dark patch counts. */
function darkQuarter(
  photo: PhotoSample,
  framing: Framing,
  frame: { width: number; height: number },
  region: Region,
) {
  const scale =
    Math.max(frame.width / photo.width, frame.height / photo.height) *
    framing.zoom;
  const visibleWidth = frame.width / scale;
  const visibleHeight = frame.height / scale;
  const left = ((photo.width - visibleWidth) * framing.x) / 100;
  const top = ((photo.height - visibleHeight) * framing.y) / 100;

  const values: number[] = [];
  const lastRow = Math.min(
    photo.height,
    Math.ceil(top + region.bottom * visibleHeight),
  );
  const lastColumn = Math.min(
    photo.width,
    Math.ceil(left + region.right * visibleWidth),
  );
  for (
    let row = Math.max(0, Math.floor(top + region.top * visibleHeight));
    row < lastRow;
    row++
  ) {
    for (
      let column = Math.max(0, Math.floor(left + region.left * visibleWidth));
      column < lastColumn;
      column++
    ) {
      values.push(photo.luminance[row * photo.width + column]);
    }
  }
  values.sort((a, b) => a - b);
  return values[Math.floor(values.length / 4)] ?? 0;
}

export function fadeFor(photo: PhotoSample, framing: CoverFraming): CoverFade {
  const forScreen = (screen: keyof CoverFraming): ScreenFade => {
    const { menu, tagline, ...frame } = SCREENS[screen];
    return {
      top:
        darkQuarter(photo, framing[screen], frame, menu) < MENU_MIN_LUMINANCE,
      bottom:
        darkQuarter(photo, framing[screen], frame, tagline) <
        TAGLINE_MIN_LUMINANCE,
    };
  };
  return { desktop: forScreen("desktop"), mobile: forScreen("mobile") };
}
