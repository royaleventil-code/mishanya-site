"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import s from "./album.module.css";

export function FeaturedShelf({ children, locale, count }: { children: ReactNode; locale: Locale; count: number }) {
  const shelf = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const he = locale === "he";
  const move = (by: number) => {
    const list = shelf.current;
    const target = list?.children[page + by];
    if (!list || !target) return;
    // Only pan the shelf. The relative offset is negative in RTL.
    const origin = list.children[0].getBoundingClientRect().left;
    list.scrollTo({ left: target.getBoundingClientRect().left - origin });
  };
  return (
    <>
      <div ref={shelf} className={s.featured} data-album-list="" onScroll={event => {
        const { scrollLeft, children } = event.currentTarget;
        if (children.length < 2) return;
        const width = Math.abs(children[0].getBoundingClientRect().left - children[1].getBoundingClientRect().left);
        if (width) setPage(Math.min(count - 1, Math.round(Math.abs(scrollLeft) / width)));
      }}>
        {children}
      </div>
      <div className={[s.controls, s.shelfControls].join(" ")}>
        <button type="button" disabled={page === 0} aria-label={he ? "לתוכנית הקודמת" : "Предыдущая программа"} onClick={() => move(-1)}>
          <ArrowLeft aria-hidden />
        </button>
        <span dir="ltr" aria-live="polite">{page + 1} / {count}</span>
        <button type="button" disabled={page >= count - 1} aria-label={he ? "לתוכנית הבאה" : "Следующая программа"} onClick={() => move(1)}>
          <ArrowRight aria-hidden />
        </button>
      </div>
    </>
  );
}
