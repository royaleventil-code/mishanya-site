"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { subscribeA11y } from "@/lib/a11y";
import "./motion.css";

const entrants = "[data-album-enter], [data-album-list] > *";

// The first screen animates in CSS, even before hydration. Replay that entrance
// once for items initially below the fold, including rows appended by “Show more”.
export function useAlbumMotion(path: string) {
  useEffect(() => {
    const main = document.getElementById("main");
    if (!main?.querySelector(entrants) || !("IntersectionObserver" in window)) return;

    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.toggleAttribute("data-album-wait", !isIntersecting);
        if (isIntersecting) {
          seen.add(target);
          observer.unobserve(target);
        }
      }
    }, { rootMargin: "8px 0px 32px" });

    const watch = (node: Element) => {
      if (!seen.has(node)) observer.observe(node);
    };
    main.querySelectorAll(entrants).forEach(watch);

    // Only children added to marked lists (programs, characters, photos) are
    // relevant. Ignore everything inside the cards, including lazy images.
    const additions = new MutationObserver(changes => {
      for (const { target, addedNodes, removedNodes } of changes) {
        const list = target instanceof Element && target.hasAttribute("data-album-list");
        removedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          if (list) observer.unobserve(node);
          else node.querySelectorAll(entrants).forEach(child => observer.unobserve(child));
        });
        addedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          if (list || node.matches(entrants)) watch(node);
          else node.querySelectorAll(entrants).forEach(watch);
        });
      }
    });
    additions.observe(main, { subtree: true, childList: true });
    return () => {
      observer.disconnect();
      additions.disconnect();
      main.querySelectorAll("[data-album-wait]").forEach(el => el.removeAttribute("data-album-wait"));
    };
  }, [path]);
}

export function motionAllowed() {
  return !document.documentElement.classList.contains("a11y-no-motion")
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribeMotion(change: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", change);
  const unsubscribe = subscribeA11y(change);
  return () => {
    media.removeEventListener("change", change);
    unsubscribe();
  };
}

export function useMotionAllowed() {
  return useSyncExternalStore(subscribeMotion, motionAllowed, () => false);
}

// React reuses existing buttons when a filter removes or reorders matches.
// Only the moved buttons need a transition. The CSS already handles new ones.
export function useResultMotion(resultIds: string) {
  const list = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<Element, number>());

  useLayoutEffect(() => {
    const children = Array.from(list.current?.children ?? []);
    const before = previous.current;
    previous.current = new Map(children.map((node, i) => [node, i]));
    if (!before.size || !motionAllowed() || !Element.prototype.animate) return;
    const moved = children.filter((el, i) => before.has(el) && before.get(el) !== i
      && !el.hasAttribute("data-album-wait"));
    const animations = moved.filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.top < window.innerHeight && rect.bottom > 0;
    }).map((el, i) => el.animate(
      [{ opacity: .34, translate: "0 10px" }, { opacity: 1, translate: "0 0" }],
      { duration: 290, delay: Math.min(i, 3) * 24, easing: "cubic-bezier(.2,.78,.24,1)", fill: "backwards" },
    ));
    return () => animations.forEach(animation => animation.cancel());
  }, [resultIds]);

  return list;
}
