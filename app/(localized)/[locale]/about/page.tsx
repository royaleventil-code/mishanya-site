import AboutContent from "@/components/about/AboutContent";
import { SiteFooter } from "@/components/home/SiteFooter";
import { createPageMetadata, siteName } from "@/lib/seo";
import { isLocale, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params;
  const locale: Locale = isLocale(localeParam) ? localeParam : "ru";
  const name = siteName(locale);

  return createPageMetadata({
    title: locale === "he" ? `עלינו | ${name}` : `О нас | ${name}`,
    description:
      locale === "he"
        ? "הצוות של מישניה בארץ הפלאות הפיק יותר מ־10,000 אירועים לילדים בישראל במשך 11 שנים. הכירו את המנחים שלנו בעברית וברוסית."
        : "Команда «Мишаня в Стране Чудес» провела более 10 000 детских праздников за 11 лет в Израиле. Познакомьтесь с ведущими, которые работают на русском и иврите.",
    path: `/${locale}/about`,
    canonicalPath: `/${locale}/about`,
    locale,
  });
}

export default async function LocalizedAboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params;
  const locale: Locale = isLocale(localeParam) ? localeParam : "ru";
  return (
    <>
      <AboutContent locale={locale} />
      <SiteFooter locale={locale} />
    </>
  );
}
