import { ArrowRight, Clock, MapPin, Users } from "lucide-react";
import { BidiText } from "@/components/BidiText";
import { ProgramCoverImage } from "@/components/ProgramCoverImage";
import { ProgramDiscount } from "@/components/ProgramDiscount";
import { getDictionary } from "@/lib/dictionaries";
import type { Hero, Program } from "@/lib/types";
import type { Locale } from "@/lib/i18n";
import { formatProgramPriceLabel, formatShekelPrice, hasStartingPrice } from "@/lib/prices";
import { AlbumPhoto, type AlbumPhotoId } from "./AlbumPhoto";
import a from "./album.module.css";
import s from "./catalog.module.css";

type Props = {
  program: Program;
  locale: Locale;
  hero?: Hero;
  featured?: boolean;
  photo?: AlbumPhotoId | "cover";
  cover?: string;
  priority?: boolean;
  heading?: "h2" | "h3";
  sizes?: string;
};

export function ProgramSummary({ program, locale, photo, hero, featured, cover, priority, heading: Title = "h2", sizes }: Props) {
  const { labels } = getDictionary(locale).catalog;
  const place = program.locations.length === 1 ? program.locations[0] : null;
  const he = locale === "he";

  return (
    <>
      <div className={photo ? a.eventPhoto : s.cardCover}>
        {photo && photo !== "cover" ? (
          <AlbumPhoto id={photo} locale={locale} sizes={sizes ?? "33vw"} />
        ) : cover ? (
          <ProgramCoverImage src={cover} alt="" loading="lazy" priority={priority} sizes={sizes}
            className="h-full w-full object-cover" style={{ objectPosition: photo ? "center top" : "center 30%" }} />
        ) : (
          <span aria-hidden className="text-7xl">{program.emoji}</span>
        )}
        {program.ruOnly && <span className={s.ruOnly}>{labels.ruOnlyBadge}</span>}
      </div>
      <div className={a.details}>
        {hero && <span className={s.match} data-featured={featured}>
          {featured ? (he ? "דמות מרכזית" : "По теме героя") : (he ? "דמות לבחירה" : "Герой на выбор")}
        </span>}
        <Title><BidiText locale={locale}>{program.title}</BidiText></Title>
        {program.tagline && <p><BidiText locale={locale}>{program.tagline}</BidiText></p>}
        <div className={a.facts}>
          <span><Clock size={17} aria-hidden /><span><BidiText locale={locale}>{program.durationLabel}</BidiText></span></span>
          <span><Users size={17} aria-hidden /><span><BidiText locale={locale}>
            {program.maxKids === null ? labels.unlimitedKids : labels.upToKids(program.maxKids) + (he ? " ילדים" : " детей")}
          </BidiText></span></span>
          {place && <span><MapPin size={17} aria-hidden />
            {place === "indoor" ? labels.indoorOnly : he ? "בחוץ בלבד" : "Только на улице"}
          </span>}
        </div>
        <ProgramDiscount program={program} locale={locale} />
        <div className={a.priceRow}>
          <strong>
            {he ? <>{hasStartingPrice(program.id) && "החל מ־"}<bdi dir="ltr">{formatShekelPrice(program.priceFrom, locale)}</bdi></>
              : formatProgramPriceLabel(program.id, program.priceFrom, locale)}
          </strong>
          <span><span>{labels.details}</span><ArrowRight aria-hidden size={18} /></span>
        </div>
      </div>
    </>
  );
}
