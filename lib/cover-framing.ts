import z from "zod";

export const MAX_COVER_ZOOM = 3;

export const framingSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  zoom: z.number().min(1).max(MAX_COVER_ZOOM),
});

/** The hero is wide on a computer and tall on a phone, so each has its own framing. */
export const coverFramingSchema = z.object({
  desktop: framingSchema,
  mobile: framingSchema,
});

/**
 * How a photo fills a frame. `x` and `y` are percentages in the sense of CSS
 * `object-position`; `zoom` multiplies the size at which it just covers.
 */
export type Framing = z.infer<typeof framingSchema>;
export type CoverFraming = z.infer<typeof coverFramingSchema>;

export const CENTERED: Framing = { x: 50, y: 50, zoom: 1 };
/** Where a portrait starts, so the face is not cut off. */
export const TOP: Framing = { x: 50, y: 0, zoom: 1 };

/** Styles for an `object-cover` photo. */
export function framingStyle({ x, y, zoom }: Framing) {
  const position = `${x}% ${y}%`;
  return { objectPosition: position, transformOrigin: position, scale: zoom };
}

type CoverFramingColumns = {
  coverFocusX: number;
  coverFocusY: number;
  coverZoom: number;
  coverMobileFocusX: number;
  coverMobileFocusY: number;
  coverMobileZoom: number;
};

export function framingFromColumns(row: CoverFramingColumns): CoverFraming {
  return {
    desktop: { x: row.coverFocusX, y: row.coverFocusY, zoom: row.coverZoom },
    mobile: {
      x: row.coverMobileFocusX,
      y: row.coverMobileFocusY,
      zoom: row.coverMobileZoom,
    },
  };
}

export function framingToColumns({
  desktop,
  mobile,
}: CoverFraming): CoverFramingColumns {
  return {
    coverFocusX: desktop.x,
    coverFocusY: desktop.y,
    coverZoom: desktop.zoom,
    coverMobileFocusX: mobile.x,
    coverMobileFocusY: mobile.y,
    coverMobileZoom: mobile.zoom,
  };
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

type Size = { width: number; height: number };

/** Moves the photo with the pointer, stopping at its edges so no gap shows. */
export function panFraming(
  framing: Framing,
  movedBy: { x: number; y: number },
  frame: Size,
  photo: Size,
): Framing {
  const scale =
    Math.max(frame.width / photo.width, frame.height / photo.height) *
    framing.zoom;
  const pan = (percent: number, moved: number, hidden: number) =>
    hidden < 1 ? percent : clamp(percent - (moved / hidden) * 100, 0, 100);

  return {
    ...framing,
    x: pan(framing.x, movedBy.x, photo.width * scale - frame.width),
    y: pan(framing.y, movedBy.y, photo.height * scale - frame.height),
  };
}

export function zoomFraming(framing: Framing, zoom: number): Framing {
  return { ...framing, zoom: clamp(zoom, 1, MAX_COVER_ZOOM) };
}
