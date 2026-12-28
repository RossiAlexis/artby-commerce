import z from "zod";
import { coverFadeSchema } from "./cover-fade";
import {
  coverFramingSchema,
  framingSchema,
  framingToColumns,
} from "./cover-framing";

/** Which Site Settings photo is being framed, and how. */
export const imagePlacementSchema = z.discriminatedUnion("field", [
  z.object({
    field: z.literal("cover"),
    framing: coverFramingSchema,
    fade: coverFadeSchema,
  }),
  z.object({ field: z.literal("about"), framing: framingSchema }),
]);

export type ImagePlacement = z.infer<typeof imagePlacementSchema>;

export function placementToColumns(placement: ImagePlacement) {
  return placement.field === "cover"
    ? { ...framingToColumns(placement.framing), coverFade: placement.fade }
    : { aboutFraming: placement.framing };
}
