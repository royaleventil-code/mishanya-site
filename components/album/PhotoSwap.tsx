"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motionAllowed } from "./useAlbumMotion";
import s from "./album.module.css";

// Retain the last complete photograph until the replacement pixels are ready.
// React keeps the decoded layer (same key) when it becomes the resting image.
export function PhotoSwap<T extends string>({ photo, className, children }: {
  photo: T;
  className: string;
  children: (key: T) => ReactNode;
}) {
  const [shown, setShown] = useState(photo);
  const incoming = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const layer = incoming.current;
    const image = layer?.querySelector("img");
    if (!layer || !image || photo === shown) return;
    let stale = false;
    let fade: Animation | undefined;
    const ready = async () => {
      try {
        await image.decode();
      } catch {
        // An interrupted srcset request or a rapid second swipe may reject decode().
        if (!image.naturalWidth) {
          if (!stale && !image.complete) image.addEventListener("load", ready, { once: true });
          return;
        }
      }
      if (stale) return;
      if (!motionAllowed() || !layer.animate) {
        setShown(photo);
        return;
      }
      fade = layer.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 340, easing: "cubic-bezier(.26,.02,.2,1)", fill: "forwards",
      });
      fade.onfinish = () => { if (!stale) setShown(photo); };
    };
    void ready();
    return () => {
      stale = true;
      image.removeEventListener("load", ready);
      fade?.cancel();
    };
  }, [photo, shown]);

  return (
    <span className={`${s.photoStage} ${className}`}>
      <span key={shown} aria-hidden={photo !== shown}>{children(shown)}</span>
      {photo !== shown && <span key={photo} ref={incoming}>{children(photo)}</span>}
    </span>
  );
}
