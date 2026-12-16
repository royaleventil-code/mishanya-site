import Link from "next/link";
import { ProgramSummary } from "@/components/album/ProgramSummary";
import type { Program } from "@/lib/types";
import { localePath, type Locale } from "@/lib/i18n";
import { SEGMENTS } from "@/lib/segments";
import a from "@/components/album/album.module.css";
import s from "@/components/album/catalog.module.css";

/**
 * Обложка для статичного контекста (нет пола/возраста): первое правило
 * audienceCovers без ограничений по аудитории (segment "all" или пустое) - 
 * та же семантика, что getProgramCover(program, "all", undefined) в каталоге.
 */
function staticProgramCover(program: Program): string | undefined {
  const universalRule = program.audienceCovers?.find(
    (rule) =>
      (!rule.segment || rule.segment === "all") &&
      !rule.gender &&
      rule.age === undefined &&
      rule.minAge === undefined &&
      rule.maxAge === undefined,
  );
  return universalRule?.cover ?? program.cover;
}

/**
 * Карточка программы 1:1 как в основном каталоге (ProgramsSection.ProgramCard),
 * но статичная ссылка на /{locale}/programs/{id} вместо модалки - для
 * SSG-страниц городов, площадок, сезонов и «похожих программ».
 */
export function ProgramCatalogCard({
  locale,
  program,
  accent = SEGMENTS.all.accent,
}: {
  locale: Locale;
  program: Program;
  accent?: string;
}) {
  const cover = staticProgramCover(program);

  return (
    <Link href={localePath(locale, `/programs/${program.id}`)} prefetch={false}
      className={[a.feature, a.event, s.card, s.linkedCard].join(" ")} data-album-enter=""
      style={{ outlineColor: accent }}>
      <ProgramSummary program={program} cover={cover} locale={locale} heading="h3" />
    </Link>
  );
}
