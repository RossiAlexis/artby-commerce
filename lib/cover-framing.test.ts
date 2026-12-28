import { describe, expect, it } from "vitest";
import {
  CENTERED,
  coverFramingSchema,
  panFraming,
  zoomFraming,
} from "./cover-framing";

const frame = { width: 100, height: 100 };
const widePhoto = { width: 400, height: 200 };

describe("panFraming", () => {
  it("moves the photo exactly as far as the pointer", () => {
    // Covering a 100px frame, the photo is 200px wide with 100px hidden.
    expect(panFraming(CENTERED, { x: 20, y: 0 }, frame, widePhoto).x).toBe(30);
  });

  it("stops at the photo's edges", () => {
    expect(panFraming(CENTERED, { x: 900, y: 0 }, frame, widePhoto).x).toBe(0);
    expect(panFraming(CENTERED, { x: -900, y: 0 }, frame, widePhoto).x).toBe(
      100,
    );
  });

  it("moves along a direction only when part of the photo is hidden there", () => {
    const moved = { x: 0, y: 20 };
    expect(panFraming(CENTERED, moved, frame, widePhoto).y).toBe(50);
    expect(
      panFraming(zoomFraming(CENTERED, 2), moved, frame, widePhoto).y,
    ).toBe(30);
  });
});

describe("zoomFraming", () => {
  it("never leaves the frame uncovered or passes the maximum", () => {
    expect(zoomFraming(CENTERED, 0.2).zoom).toBe(1);
    expect(zoomFraming(CENTERED, 9).zoom).toBe(3);
  });
});

it("rejects a framing outside the photo", () => {
  const invalid = { ...CENTERED, x: 140 };
  expect(
    coverFramingSchema.safeParse({ desktop: invalid, mobile: CENTERED })
      .success,
  ).toBe(false);
});
