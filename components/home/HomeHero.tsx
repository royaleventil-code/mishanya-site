"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DevPriceMenu } from "@/components/DevPriceMenu";
import { Rating } from "@/components/album/Rating";
import { PhotoBook } from "@/components/album/PhotoBook";
import { localePath, type Locale } from "@/lib/i18n";
import s from "@/components/album/album.module.css";

export function HomeHero({ locale = "ru" }: { locale?: Locale }) {
  const he = locale === "he";
  return (
    <section className={`${s.wrap} ${s.hero}`}>
      <div className={s.intro} data-album-enter="">
        <Rating locale={locale} />
        <h1 className={s.headline}>
          {he ? (
            <><span>יום הולדת</span>{" "}<span>עם המון</span>{" "}<span><em>וואו!</em></span></>
          ) : (
            <><span>Детский</span>{" "}<span>праздник</span>{" "}<span>со своим <em>вау!</em></span></>
          )}
        </h1>
      </div>
      <PhotoBook locale={locale} />
      <div className={s.introEnd} data-album-enter="next">
        <p>{he ? "הפעלות, קווסטים ומופעים לילדים בכל הארץ. בעברית וברוסית." : "Аниматоры, квесты и шоу по всему Израилю. На русском и иврите."}</p>
        <div className={s.ctas}>
          <DevPriceMenu locale={locale} trigger={({ open, onClick }) => (
            <button className={s.primary} type="button" onClick={onClick} aria-expanded={open} aria-haspopup="dialog">
              {he ? "בחירת חגיגה" : "Подобрать праздник"}<ArrowRight strokeWidth={3} aria-hidden />
            </button>
          )} />
          <Link href={localePath(locale, "/all")} className={s.textLink} prefetch={false}>
            {he ? "לכל המחירים" : "Все цены"}
          </Link>
        </div>
      </div>
    </section>
  );
}
