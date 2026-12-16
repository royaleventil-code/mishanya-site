import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { heroTitle } from "@/lib/segments";
import s from "@/components/album/story.module.css";
import Link from "next/link";
import { CITIES, hasCityCopy } from "@/data/cities";
import { HOLIDAYS } from "@/data/holidays";
import { VENUES } from "@/data/venues";
import { MUNICIPALITIES_COPY, BUSINESS_COPY } from "@/data/b2b";
import { SHOWS_PAGE_COPY } from "@/data/shows";
import { VIDEOS_PAGE_COPY } from "@/data/videos";
import { CHARITY_PAGE_COPY } from "@/data/charity";
import { BAR_MITZVAH_COPY } from "@/data/bar-mitzvah";
import { BRIT_MILA_COPY } from "@/data/brit-mila";
import { BLOG_UI } from "@/data/blog";
import { BidiText } from "@/components/BidiText";
import { getDictionary } from "@/lib/dictionaries";
import { localePath, type Locale } from "@/lib/i18n";
import { WA_DISPLAY, WA_NUMBER, getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";

export function SiteFooter({ locale = "ru" }: { locale?: Locale }) {
  const dict = getDictionary(locale);
  const waMessages = getWhatsAppMessages(locale);

  const he = locale === "he";
  const { common } = dict;
  const links = (items: string[][]) => items.filter(([,label]) => label).map(([url,label]) => (
    <Link key={url} prefetch={false} href={localePath(locale, url)}>
      <BidiText locale={locale}>{label}</BidiText>
    </Link>
  ));

  const cities = CITIES.filter(city => hasCityCopy(locale, city.id))
    .map(city => [`/city/${city.id}`, city.copy[locale].name]);
  const occasions = [
    ...VENUES.map(venue => [`/venue/${venue.id}`, venue.copy[locale].name]),
    ...HOLIDAYS.map(holiday => [`/holiday/${holiday.id}`, holiday.copy[locale].name]),
    ["/bar-mitzvah", BAR_MITZVAH_COPY[locale].breadcrumb],
    ["/brit-mila", BRIT_MILA_COPY[locale].breadcrumb],
  ];
  const more = [
    ["/municipalities", MUNICIPALITIES_COPY[locale].breadcrumb],
    ["/business", BUSINESS_COPY[locale].breadcrumb],
    ["/shows", SHOWS_PAGE_COPY[locale].breadcrumb],
    ["/videos", VIDEOS_PAGE_COPY[locale].breadcrumb],
    ["/charity", CHARITY_PAGE_COPY[locale].breadcrumb],
  ];
  const directories = [
    { label: common.citiesTitle, items: cities },
    { label: he ? "אירועים ומקומות לחגיגה" : "Поводы и площадки", items: occasions },
    { label: he ? "עוד במישניה" : "Ещё о Мишане", items: more },
  ];

  return (
    <footer className={s.footer}>
      <div className={s.footInner}>
        <div className={s.footTop}>
          <div className={s.footBrand}>
            <Link href={localePath(locale)} prefetch={false}>
              <Image src={`/album/logo-${locale}.webp`} alt={dict.brand.logoAlt} width={320} height={he ? 208 : 266} />
            </Link>
            <p>{he ? "ימי הולדת, מופעים וקווסטים לילדים בכל הארץ. בעברית וברוסית." : "Дни рождения, шоу и квесты для детей по всему Израилю. На русском и иврите."}</p>
          </div>
          <nav aria-label={common.programs}>
            <strong>{common.programs}</strong>
            {links([
              ["/all", he ? "כל התוכניות והמחירים" : "Все программы и цены"],
              ["/quests", he ? "קווסטים" : "Квесты"],
              ["/holiday/new-year", common.newYearPrograms],
              ["/formats", common.formats],
            ])}
            <Link prefetch={false} href={`/invite/create?lang=${locale}`}>
              {he ? "יצירת הזמנה לאירוע" : "Создать приглашение"}
            </Link>
          </nav>
          <nav aria-label={common.site}>
            <strong>{common.site}</strong>
            {links([
              ["/about", common.about], ["/gallery", common.gallery],
              ["/faq", common.faqShort], ["/blog", BLOG_UI[locale].navLabel], ["/contacts", common.contacts],
            ])}
          </nav>
          <div className={s.footContacts}>
            <strong>{common.contacts}</strong>
            <a href={`tel:+${WA_NUMBER}`} dir="ltr">{WA_DISPLAY}</a>
            <a href={whatsappLink(waMessages.default)} target="_blank" rel="noreferrer">
              <BidiText locale={locale}>{common.writeWhatsapp}</BidiText>
            </a>
            <a href="mailto:royal.eventil@gmail.com" dir="ltr">royal.eventil@gmail.com</a>
            <nav aria-label={common.social}>
              <a href="https://www.instagram.com/show.mishanya/" target="_blank" rel="noreferrer">Instagram</a>
              <a href="https://www.facebook.com/royaleventisrael/" target="_blank" rel="noreferrer">Facebook</a>
              <a href="https://www.youtube.com/channel/UCo189jVSku-2H_0Rgrw9JCw" target="_blank" rel="noreferrer">YouTube</a>
            </nav>
          </div>
        </div>
        <div className={s.footIndex}>
          <details>
            <summary>{common.byAgeTitle}<ChevronDown aria-hidden /></summary>
            {(["boy", "girl"] as const).map(gender => (
              <div key={gender} className={s.ageRows}>
                <strong>{gender === "boy" ? common.boys : common.girls}</strong>
                <div className={s.ageNumbers}>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map(age => (
                    <Link prefetch={false} key={age} aria-label={heroTitle(gender, age, gender, locale)}
                      href={localePath(locale, `/${gender}/${age}`)} className={s.footerAge}>{age}</Link>
                  ))}
                </div>
              </div>
            ))}
          </details>
          {directories.filter(({items}) => items.some(([,name]) => name)).map(({label,items}) => (
            <details key={label}>
              <summary>{label}<ChevronDown aria-hidden /></summary>
              <div className={s.footLinks}>{links(items)}</div>
            </details>
          ))}
        </div>
        <div className={s.footBottom}>
          <span><BidiText locale={locale}>{`© 2026 ${dict.brand.name} · Royal Event Israel`}</BidiText></span>
          <Link prefetch={false} href={localePath(locale, "/accessibility")}>{dict.a11y.statementLink}</Link>
        </div>
      </div>
    </footer>
  );
}
