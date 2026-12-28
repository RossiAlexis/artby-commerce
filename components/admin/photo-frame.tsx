"use client";

import { useRef } from "react";
import { FramedPhoto } from "@/components/admin/framed-photo";
import {
  MAX_COVER_ZOOM,
  panFraming,
  zoomFraming,
  type Framing,
} from "@/lib/cover-framing";
import { cn } from "@/lib/utils";

const ARROW_STEP_PX = 10;
const ARROWS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -ARROW_STEP_PX, y: 0 },
  ArrowRight: { x: ARROW_STEP_PX, y: 0 },
  ArrowUp: { x: 0, y: -ARROW_STEP_PX },
  ArrowDown: { x: 0, y: ARROW_STEP_PX },
};

type Point = { x: number; y: number };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** A frame whose photo is dragged into place and zoomed by slider or pinch. */
export function PhotoFrame({
  label,
  className,
  shape,
  imageUrl,
  framing,
  onChange,
  children,
}: {
  label: string;
  className?: string;
  /** Width over height. */
  shape: number;
  imageUrl: string;
  framing: Framing;
  onChange: (update: (current: Framing) => Framing) => void;
  /** Drawn over the photo, as the site does. */
  children?: React.ReactNode;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, Point>());

  function pan(movedBy: Point) {
    const frame = frameRef.current;
    const photo = frame?.querySelector("img");
    if (!frame || !photo?.naturalWidth) return;
    const frameSize = { width: frame.clientWidth, height: frame.clientHeight };
    const photoSize = {
      width: photo.naturalWidth,
      height: photo.naturalHeight,
    };
    onChange((current) => panFraming(current, movedBy, frameSize, photoSize));
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const pointers = pointersRef.current;
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, next);

    const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    if (!other) {
      pan({ x: next.x - previous.x, y: next.y - previous.y });
      return;
    }
    const pinch =
      distance(next, other) / Math.max(1, distance(previous, other));
    onChange((current) => zoomFraming(current, current.zoom * pinch));
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(event.pointerId);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const movedBy = ARROWS[event.key];
    if (!movedBy) return;
    event.preventDefault();
    pan(movedBy);
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-medium text-[#1c1917]">{label}</p>
      <div
        ref={frameRef}
        role="application"
        tabIndex={0}
        aria-label={`Mover la imagen en ${label.toLowerCase()}, con el mouse, el dedo o las flechas`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        className={cn(
          "focus-visible:ring-primary relative w-full cursor-grab touch-none overflow-hidden rounded-[6px] bg-[#d9d7d5] outline-none select-none focus-visible:ring-2 active:cursor-grabbing",
          className,
        )}
        style={{ aspectRatio: shape }}
      >
        <FramedPhoto imageUrl={imageUrl} framing={framing} />
        {children}
      </div>
      <input
        type="range"
        min={1}
        max={MAX_COVER_ZOOM}
        step={0.01}
        value={framing.zoom}
        onChange={(event) => {
          const zoom = Number(event.target.value);
          onChange((current) => zoomFraming(current, zoom));
        }}
        aria-label={`Zoom en ${label.toLowerCase()}`}
        className="accent-primary w-full"
      />
    </div>
  );
}
