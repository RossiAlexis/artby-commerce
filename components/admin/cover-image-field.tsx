"use client";

import { useState } from "react";
import { SiteSettingsImageUpload } from "@/components/admin/site-settings-image-upload";

const CENTER = { x: 50, y: 50 };
const KEY_STEP = 5;

// The hero is as wide as the screen and 75% of its height.
const PREVIEWS = [
  { label: "Computadora", className: "aspect-[1440/675] w-60" },
  { label: "Celular", className: "aspect-[390/633] w-[70px]" },
];

const clampPercent = (value: number) =>
  Math.min(100, Math.max(0, Math.round(value)));

export function CoverImageField({
  imageUrl,
  initialFocus,
}: {
  imageUrl: string;
  initialFocus: { x: number; y: number };
}) {
  const [focus, setFocus] = useState(initialFocus);

  function moveFocus(x: number, y: number) {
    setFocus({ x: clampPercent(x), y: clampPercent(y) });
  }

  function handlePointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    moveFocus(
      ((event.clientX - box.left) / box.width) * 100,
      ((event.clientY - box.top) / box.height) * 100,
    );
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    const step = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    moveFocus(focus.x + step[0], focus.y + step[1]);
  }

  return (
    <div className="flex flex-col gap-4">
      <SiteSettingsImageUpload
        field="cover"
        changeLabel="Cambiar imagen"
        onUploaded={() => setFocus(CENTER)}
        preview={
          <button
            type="button"
            aria-label="Elegir la parte importante de la imagen"
            onPointerDown={handlePointerDown}
            onKeyDown={handleKeyDown}
            className="relative block max-w-full shrink-0 cursor-crosshair border border-[#e2d8ce]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- admin-only preview at its natural proportions */}
            <img
              src={imageUrl}
              alt=""
              draggable={false}
              className="block max-h-60 max-w-full"
            />
            <span
              className="border-primary pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white/60"
              style={{ left: `${focus.x}%`, top: `${focus.y}%` }}
            />
          </button>
        }
      />
      <input type="hidden" name="coverFocusX" value={focus.x} />
      <input type="hidden" name="coverFocusY" value={focus.y} />
      <p className="text-[12px] text-[#7c756f]">
        Tocá la parte más importante de la imagen. Así se va a ver recortada.
        Después guardá los cambios.
      </p>
      <div className="flex items-end gap-4">
        {PREVIEWS.map(({ label, className }) => (
          <figure key={label} className="flex flex-col gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin-only preview */}
            <img
              src={imageUrl}
              alt=""
              data-preview={label}
              className={`border border-[#e2d8ce] object-cover ${className}`}
              style={{ objectPosition: `${focus.x}% ${focus.y}%` }}
            />
            <figcaption className="text-[12px] text-[#7c756f]">
              {label}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
