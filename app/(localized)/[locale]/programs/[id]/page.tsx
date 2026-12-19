import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Clock, MapPin, Users, UsersRound } from "lucide-react";
import { PROGRAMS } from "@/data/programs";
import { BidiText } from "@/components/BidiText";
import { SiteFooter } from "@/components/home/SiteFooter";
import { ProgramCatalogCard } from "@/components/ProgramCatalogCard";
import { ProgramCoverImage } from "@/components/ProgramCoverImage";
import { ProgramDiscount } from "@/components/ProgramDiscount";
import { PublicHeader } from "@/components/PublicHeader";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale, localePath, type Locale } from "@/lib/i18n";
import { getLocalizedProgramById, getLocalizedPrograms, hasProgramCopy } from "@/lib/localized-data";
import { matchesVisibilityRule } from "@/lib/filtering";
import { formatShekelPrice, formatProgramPriceLabel, hasStartingPrice } from "@/lib/prices";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import a from "@/components/album/album.module.css";
import s from "@/components/album/program.module.css";
import { createPageMetadata, siteUrl } from "@/lib/seo";
import { getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

// HE-страницы генерируем только для переведённых программ,
// иначе под /he оказался бы русский контент.
export function generateStaticParams({ params }: { params: { locale: string } }) {
  const locale: Locale = isLocale(params.locale) ? params.locale : "ru";
  return PROGRAMS.filter((program) => hasProgramCopy(locale, program.id)).map((program) => ({
    id: program.id,
  }));
}

// Уточнения для программ с одинаковым названием (иначе дубли title)
const TITLE_DISAMBIGUATION: Record<string, Record<Locale, string>> = {
  "paw-patrol-toddler-boys": { ru: " для мальчиков", he: " לבנים" },
  "paw-patrol-toddler-girls": { ru: " для девочек", he: " לבנות" },
};

function programDescription(locale: Locale, title: string, tagline: string | undefined, durationLabel: string, priceLabel: string): string {
  if (locale === "he") {
    // Короткий вариант шапки: полный «מבית מישניה בארץ הפלאות» давал description >170 зн.
    return `"${title}" - תוכנית יום הולדת לילדים של מישניה. ${tagline ? `${tagline}. ` : ""}${durationLabel}, ${priceLabel}. דמויות, מופעים והזמנה מהירה ב־WhatsApp.`;
  }
  return `«${title}» - программа детского праздника от Мишани. ${tagline ? `${tagline}. ` : ""}${durationLabel}, ${priceLabel}. Герои, шоу и быстрый заказ в WhatsApp.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam, id } = await params;
  const locale: Locale = isLocale(localeParam) ? localeParam : "ru";
  const program = getLocalizedProgramById(locale, id);
  const dict = getDictionary(locale);

  if (!program || !hasProgramCopy(locale, id)) {
    return { title: `${dict.common.allProgramsTitle} | ${dict.brand.name}` };
  }

  const priceLabel = formatProgramPriceLabel(program.id, program.priceFrom, locale);
  const titleSuffix = TITLE_DISAMBIGUATION[program.id]?.[locale] ?? "";
  const metadata = createPageMetadata({
    // Короткий title: длинный вариант с полным брендом резался в SERP (67-84 зн.)
    title: `${program.title}${titleSuffix} - ${locale === "he" ? "תוכנית יום הולדת | מישניה" : "детский праздник | Мишаня"}`,
    description: programDescription(locale, program.title, program.tagline, program.durationLabel, priceLabel),
    path: `/${locale}/programs/${program.id}`,
    canonicalPath: `/${locale}/programs/${program.id}`,
    image: program.cover,
    locale,
  });

  // Страховка на случай непереведённой программы (сейчас HE есть у всех 39): hreflang he не ставим
  if (!hasProgramCopy("he", id)) {
    metadata.alternates = {
      canonical: `/${locale}/programs/${program.id}`,
      languages: {
        ru: `/ru/programs/${program.id}`,
        "x-default": `/ru/programs/${program.id}`,
      },
    };
  }

  return metadata;
}

// Аудитория программы = множество «пол-возраст», для которых она видна в каталоге
// (та же семантика видимости, что filterPrograms: showFor + hiddenFor)
function audienceSet(program: NonNullable<ReturnType<typeof getLocalizedProgramById>>): Set<string> {
  const result = new Set<string>();
  for (const gender of ["boy", "girl"] as const) {
    if (!program.segments.includes(gender)) continue;
    for (let age = 1; age <= 10; age++) {
      const audience = { gender, age };
      const shown =
        !program.showFor || program.showFor.some((rule) => matchesVisibilityRule(rule, gender, audience));
      const hidden = program.hiddenFor?.some((rule) => matchesVisibilityRule(rule, gender, audience)) ?? false;
      if (shown && !hidden) result.add(`${gender}-${age}`);
    }
  }
  return result;
}

// Похожие программы: та же аудитория (пересечение множеств «пол-возраст»), ближе по цене - выше
function relatedPrograms(locale: Locale, current: NonNullable<ReturnType<typeof getLocalizedProgramById>>) {
  const currentAudience = audienceSet(current);
  return getLocalizedPrograms(locale)
    .filter((program) => program.id !== current.id && hasProgramCopy(locale, program.id))
    .map((program) => {
      let overlap = 0;
      for (const key of audienceSet(program)) {
        if (currentAudience.has(key)) overlap += 1;
      }
      return { program, overlap };
    })
    .filter((entry) => entry.overlap > 0)
    .sort(
      (a, b) =>
        b.overlap - a.overlap ||
        Math.abs(a.program.priceFrom - current.priceFrom) - Math.abs(b.program.priceFrom - current.priceFrom),
    )
    .slice(0, 4)
    .map((entry) => entry.program);
}

function programJsonLd(locale: Locale, program: NonNullable<ReturnType<typeof getLocalizedProgramById>>) {
  const dict = getDictionary(locale);
  const pageUrl = siteUrl(`/${locale}/programs/${program.id}`);

  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": `${pageUrl}#service`,
      name: program.title,
      serviceType: locale === "he" ? "תוכנית למסיבת ילדים" : "Программа детского праздника",
      description:
        program.tagline ??
        programDescription(
          locale,
          program.title,
          program.tagline,
          program.durationLabel,
          formatProgramPriceLabel(program.id, program.priceFrom, locale),
        ),
      image: program.cover ? siteUrl(program.cover) : undefined,
      url: pageUrl,
      provider: { "@id": siteUrl("/#organization") },
      areaServed: { "@type": "Country", name: locale === "he" ? "ישראל" : "Израиль" },
      offers: {
        "@type": "Offer",
        url: pageUrl,
        ...(hasStartingPrice(program.id)
          ? { priceSpecification: { "@type": "PriceSpecification", minPrice: program.priceFrom, priceCurrency: "ILS" } }
          : { price: program.priceFrom, priceCurrency: "ILS" }),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: dict.common.home,
          item: siteUrl(`/${locale}`),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: dict.common.allPrograms,
          item: siteUrl(`/${locale}/all`),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: program.title,
          item: pageUrl,
        },
      ],
    },
  ];
}

export default async function LocalizedProgramPage({ params }: Props) {
  const { locale: localeParam, id } = await params;
  const locale: Locale = isLocale(localeParam) ? localeParam : "ru";
  const program = getLocalizedProgramById(locale, id);
  if (!program || !hasProgramCopy(locale, id)) notFound();

  const dict = getDictionary(locale);
  const he = locale === "he";
  const catalog = `${localePath(locale, "/all")}?program=${encodeURIComponent(program.id)}`;
  const waMessages = getWhatsAppMessages(locale);
  const indoorOnly = program.locations.length === 1 && program.locations[0] === "indoor";
  const includes = [...program.includes, ...(program.bundled ?? [])];
  const priceLabel = formatProgramPriceLabel(program.id, program.priceFrom, locale);
  const waHref = whatsappLink(
    waMessages.program(program.title, program.durationLabel, program.priceFrom, program.id),
  );
  const related = relatedPrograms(locale, program);
  // экранируем «<»: текст программы с "</script>" не должен ломать inline-скрипт
  const jsonLd = JSON.stringify(programJsonLd(locale, program)).replace(/</g, "\\u003c");

  const outdoorOnly = program.locations.length === 1 && program.locations[0] === "outdoor";
  const picksCostume = program.heroSlots.some(slot => slot.kind === "costume");
  const pick = picksCostume ? "costume" : program.heroSlots[0]?.kind ?? (program.recommendedAddonIds?.length ? "addons" : null);
  const chooseLabel = picksCostume
    ? (he ? "בחירת תחפושת למנחה" : "Выбрать костюм ведущего")
    : program.heroSlots.length
      ? (he ? "בחירת דמות" : "Выбрать героя")
      : program.recommendedAddonIds?.length
        ? (he ? "בחירת תוספות" : "Выбрать дополнения")
        : dict.common.openInCatalog;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <PublicHeader locale={locale} langHrefOverrides={hasProgramCopy("he", id) ? undefined : { he: "/he/all" }} />
      <main id="main" className={[a.feature, s.page].join(" ")}>
        <div className={s.wrap}>
          <nav aria-label={he ? "נתיב ניווט" : "Путь по сайту"}>
            <ol className={s.crumbs}>
              <li><Link href={localePath(locale)}>{dict.common.home}</Link></li>
              <li aria-hidden>·</li>
              <li><Link prefetch={false} href={localePath(locale, "/all")}>{dict.common.allPrograms}</Link></li>
              <li aria-hidden>·</li>
              <li aria-current="page"><BidiText locale={locale}>{program.title}</BidiText></li>
            </ol>
          </nav>
          <article>
            <div className={s.overview} data-album-list="">
              <div className={s.picture}>
                {program.cover ? (
                  <ProgramCoverImage src={program.cover} alt={program.title}
                    sizes="(min-width: 1280px) 563px, (min-width: 941px) 44vw, (min-width: 640px) min(90vw, 700px), 90vw"
                    wide="desktop" priority className="h-full w-full object-cover" style={{ objectPosition: "center 30%" }} />
                ) : <span aria-hidden>{program.emoji}</span>}
              </div>
              <div className={s.head}>
                <h1 className={a.sectionTitle}><BidiText locale={locale}>{program.title}</BidiText></h1>
                {program.tagline && <p><BidiText locale={locale}>{program.tagline}</BidiText></p>}
                <div className={s.facts}>
                  <span><Clock size={20} aria-hidden /><BidiText locale={locale}>{program.durationLabel}</BidiText></span>
                  <span><UsersRound size={20} aria-hidden /><BidiText locale={locale}>{program.animatorsLabel ?? `${program.animators}`}</BidiText></span>
                  <span><Users size={20} aria-hidden /><BidiText locale={locale}>
                    {program.maxKids === null ? dict.catalog.labels.unlimitedKids
                      : dict.catalog.labels.upToKids(program.maxKids) + (he ? " ילדים" : " детей")}
                  </BidiText></span>
                  {(outdoorOnly || indoorOnly) && (
                    <span><MapPin size={20} aria-hidden />
                      {indoorOnly ? dict.catalog.labels.indoorOnly : he ? "בחוץ בלבד" : "Только на улице"}
                    </span>
                  )}
                </div>
                {program.ruOnly && <p className={s.notice}>{dict.catalog.labels.ruOnlyNotice}</p>}
                <div className={s.price}>
                  <strong>
                    {hasStartingPrice(program.id) && (he ? "החל מ־" : "от ")}
                    <bdi dir="ltr">{formatShekelPrice(program.priceFrom, locale)}</bdi>
                  </strong>
                  <ProgramDiscount program={program} locale={locale} />
                </div>
                <div className={s.actions}>
                  <Link href={pick ? `${catalog}&pick=${pick}` : catalog} scroll={false} className={a.primary} prefetch={false}>{chooseLabel}<ArrowRight aria-hidden /></Link>
                  <a href={waHref} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon size={23} />WhatsApp
                  </a>
                </div>
              </div>
            </div>
            <div className={s.included} data-album-enter="">
              <h2>{dict.catalog.labels.includes}</h2>
              {program.includesHighlight && <p><BidiText locale={locale}>{program.includesHighlight}</BidiText></p>}
              <ul>
                {includes.map((item, i) => (
                  <li key={i}><Check size={19} aria-hidden strokeWidth={3} /><BidiText locale={locale}>{item}</BidiText></li>
                ))}
              </ul>
              {program.bonus && <p className={s.bonus}>
                <strong>{dict.catalog.labels.bonus}</strong>{" "}<BidiText locale={locale}>{program.bonus}</BidiText>
              </p>}
              {program.note && <p><strong>{dict.catalog.labels.important}</strong>{" "}<BidiText locale={locale}>{program.note}</BidiText></p>}
              {program.videos?.map((href,i) => (
                <a key={href} className={s.videoLink} href={href} target="_blank" rel="noreferrer">
                  {dict.catalog.labels.video(program.videos!.length > 1 ? i + 1 : undefined)}
                </a>
              ))}
              <div className={s.actions}>
                <a href={waHref} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon size={22} /><BidiText locale={locale}>{dict.catalog.labels.writeAboutProgram(program.title,priceLabel)}</BidiText>
                </a>
                <Link prefetch={false} href={catalog}>{dict.common.openInCatalog}</Link>
              </div>
            </div>
          </article>
          {related.length > 0 && (
            <section className={s.related}>
              <h2>{dict.program.relatedTitle}</h2>
              <ul>
                {related.map(item => <li key={item.id}><ProgramCatalogCard locale={locale} program={item} /></li>)}
              </ul>
            </section>
          )}
          <Link href={localePath(locale, "/all")} prefetch={false} className={a.primary}>
            {dict.common.allProgramsTitle}<ArrowRight aria-hidden />
          </Link>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
