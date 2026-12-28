"use client";

import { useSyncExternalStore } from "react";
import { useIsMobile } from "@/hooks/use-is-mobile";

/** Width over height of the hero on a typical screen of each kind. */
const TYPICAL = { desktop: 1440 / 675, mobile: 390 / 633 };

function subscribe(onStoreChange: () => void) {
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
}

/**
 * The hero's shape for the previews. It is 100vw by 75vh on the site, so its
 * shape depends on the window: this one's for the kind of screen in use, a
 * typical one for the other.
 */
export function useHeroShape() {
  const isMobile = useIsMobile();
  const here = useSyncExternalStore(
    subscribe,
    () => window.innerWidth / (window.innerHeight * 0.75),
    () => TYPICAL.desktop,
  );
  return isMobile
    ? { ...TYPICAL, mobile: here }
    : { ...TYPICAL, desktop: here };
}
