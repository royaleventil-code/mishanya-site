import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { AlbumPhotoId } from "@/components/album/AlbumPhoto";
import { ProgramSummary } from "@/components/album/ProgramSummary";
import { FeaturedShelf } from "@/components/album/FeaturedShelf";
import { getDictionary } from "@/lib/dictionaries";
import { localePath, type Locale } from "@/lib/i18n";
import { getLocalizedPrograms } from "@/lib/localized-data";
import s from "@/components/album/album.module.css";

// This is the homepage lineup. The full and age-specific catalogs keep their own order.
const featured: [string, AlbumPhotoId | "cover"][] = [
  ["chemistry", "chemistry"], ["mishanya", "host"], ["super-heroes", "cover"],
  ["standart", "cover"], ["start", "cover"],
];
const sizes = "(max-width: 619px) 86vw, (max-width: 959px) 45vw, (max-width: 1259px) 30vw, min(18vw, 258px)";

export function ProgramsShowcase({ locale = "ru" }: { locale?: Locale }) {
  const dict = getDictionary(locale);
  const programs = getLocalizedPrograms(locale);
  const he = locale === "he";
  const selection = featured.flatMap(([id, photo]) => {
    const program = programs.find(item => item.id === id);
    return program ? [{ program, photo }] : [];
  });
  return (
    <section id="programs" className={s.showcase}>
      <div className={s.wrap}>
        <h2 className={s.title} data-album-enter="">{dict.common.pricesDialogTitle}</h2>
        <FeaturedShelf locale={locale} count={selection.length}>
          {selection.map(({ program, photo }) => (
            <Link key={program.id} href={`${localePath(locale, "/all")}?program=${encodeURIComponent(program.id)}`}
              className={s.event} prefetch={false}>
              <ProgramSummary program={program} locale={locale} heading="h3" cover={program.cover} photo={photo} sizes={sizes} />
            </Link>
          ))}
        </FeaturedShelf>
        <p className={s.note}>{he ? "פתחו תוכנית כדי לראות מה כלול ואילו תוספות אפשר לבחור." : "Откройте программу, чтобы узнать, что входит в цену и что можно добавить."}</p>
        <Link href={localePath(locale, "/all")} prefetch={false} className={s.primary}>
          {dict.home.programs.allCta}<ArrowRight aria-hidden />
        </Link>
      </div>
    </section>
  );
}
