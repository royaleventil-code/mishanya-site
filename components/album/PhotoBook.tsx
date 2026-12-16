"use client";

import { useState } from "react";
import { useAlbumNavigation } from "./useAlbumNavigation";
import { PhotoSwap } from "./PhotoSwap";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";
import { AlbumPhoto, type AlbumPhotoId } from "./AlbumPhoto";
import type { Locale } from "@/lib/i18n";
import s from "./album.module.css";

const moments = [
  ["bubbles", "Вот это да!", "איזה כיף!"],
  ["cake", "Загадай!", "מה המשאלה?"],
  ["parade", "Все под купол!", "כולם ביחד!"],
  ["dogs", "Дай лапу!", "תן כיף!"],
  ["gold", "Пусть летит!", "גשם של קונפטי!"],
] as const satisfies ReadonlyArray<readonly [AlbumPhotoId, string, string]>;

export function PhotoBook({ locale }: { locale: Locale }) {
  const he = locale === "he";
  const [index, setIndex] = useState(0);
  const [photo, ruText, heText] = moments[index];
  const change = (by: number) => setIndex(current => (current + by + moments.length) % moments.length);
  const navigation = useAlbumNavigation(locale, change);

  return (
    <div className={s.book} data-album-enter="photo" role="region" aria-label={he ? "תמונות מהחגיגות" : "Фотографии с праздников"}
      {...navigation}>
      <div className={s.snapshot}>
        <PhotoSwap photo={photo} className={s.photo}>
          {id => <AlbumPhoto id={id} locale={locale} priority
            sizes="(max-width: 759px) min(84vw, 495px), (max-width: 1487px) 42vw, 625px" />}
        </PhotoSwap>
        <div className={s.captionRow}>
          <div className={s.handwriting} aria-live="polite" aria-atomic="true">
            <span key={photo}>{he ? heText : ruText}</span>
            <Heart size={34} strokeWidth={3} aria-hidden />
            <span className="sr-only">{index + 1} / {moments.length}</span>
          </div>
          <div className={s.controls}>
            <button type="button" onClick={() => change(-1)} aria-label={he ? "תמונה קודמת" : "Предыдущее фото"}>
              <ArrowLeft aria-hidden />
            </button>
            <button type="button" onClick={() => change(1)} aria-label={he ? "תמונה הבאה" : "Следующее фото"}>
              <ArrowRight aria-hidden />
            </button>
          </div>
        </div>
      </div>
      <Image className={s.crown} src="/album/crown.webp" alt="" width={440} height={306} loading="eager" />
      <Image className={s.daisy} src="/album/daisy.webp" alt="" width={396} height={390} loading="eager" />
      <div className={s.bubbles} aria-hidden>
        {[1,2,3,4,5,6].map(n => <Image key={n} src="/album/bubble.webp" alt="" width={344} height={345} loading="eager" />)}
      </div>
    </div>
  );
}
