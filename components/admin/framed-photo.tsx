import { framingStyle, type Framing } from "@/lib/cover-framing";

/** A photo cropped to its parent the way the site crops it. */
export function FramedPhoto({
  imageUrl,
  framing,
}: {
  imageUrl: string;
  framing: Framing;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- admin-only preview, also used for a local file that has no URL to optimize
    <img
      src={imageUrl}
      alt=""
      draggable={false}
      className="absolute inset-0 size-full object-cover"
      style={framingStyle(framing)}
    />
  );
}
