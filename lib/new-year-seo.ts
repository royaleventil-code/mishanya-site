import { NEW_YEAR_PHOTO_SIZE, newYearPath, type NewYearProgram } from "@/data/new-year";
import type { Locale } from "@/lib/i18n";
import { createPageMetadata } from "@/lib/seo";

export function createNewYearProgramMetadata(program: NewYearProgram, locale: Locale) {
  const photo = program.photo ?? program.cardPhoto ?? "winter";
  const [imageWidth, imageHeight] = NEW_YEAR_PHOTO_SIZE[photo];
  return createPageMetadata({
    title: locale === "ru" && program.id === "ded-moroz"
      ? `Дед Мороз на дом в Израиле - от ${Math.min(...program.options.map((o) => o.price))} ₪ | Мишаня`
      : `${program.name[locale]} | ${locale === "ru" ? "Новый год с Мишаней" : "נובי גוד עם מישניה"}`,
    description: program.description[locale],
    path: newYearPath(locale, program.id),
    image: `/new-year/${photo}-1000.webp`,
    imageWidth,
    imageHeight,
    locale,
  });
}
