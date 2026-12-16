"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { useAlbumNavigation } from "./useAlbumNavigation";
import type { Locale } from "@/lib/i18n";
import s from "./album.module.css";

export function Dialog({ locale, label, children, close, navigation, variant, wide = false }: {
  locale: Locale;
  label: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  variant?: "picker" | "portrait";
  navigation?: ReturnType<typeof useAlbumNavigation>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    const opener = document.activeElement;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previous;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog {...navigation} ref={ref} data-variant={variant} aria-label={label} className={`${s.dialog} ${wide ? s.wide : ""}`}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className={s.panel}>
        <button type="button" className={s.close} onClick={close} aria-label={locale === "he" ? "סגירה" : "Закрыть"}>
          <X size={22} aria-hidden />
        </button>
        {children}
      </div>
    </dialog>
  );
}
