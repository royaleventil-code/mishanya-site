"use client";

import { useRef, type KeyboardEvent, type TouchEvent } from "react";
import type { Locale } from "@/lib/i18n";

export function useAlbumNavigation(locale: Locale, move: (step: number) => void) {
  const touch = useRef<[number, number] | null>(null);
  const direction = locale === "he" ? -1 : 1;
  return {
    onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -direction : direction);
      }
    },
    onTouchStart(event: TouchEvent) {
      const point = event.touches[0];
      touch.current = event.touches.length === 1 ? [point.clientX, point.clientY] : null;
    },
    onTouchCancel() { touch.current = null; },
    onTouchEnd(event: TouchEvent) {
      if (!touch.current) return;
      const [x, y] = touch.current;
      touch.current = null;
      const point = event.changedTouches[0];
      const dx = x - point.clientX;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(y - point.clientY)) move(Math.sign(dx) * direction);
    },
  };
}
