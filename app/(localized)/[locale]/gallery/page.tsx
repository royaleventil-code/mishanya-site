import GalleryContent from "@/components/gallery/GalleryContent";
import { SiteFooter } from "@/components/home/SiteFooter";
import { createPageMetadata, siteName } from "@/lib/seo";
import { isLocale, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params;
  const locale: Locale = isLocale(localeParam) ? localeParam : "ru";
  const name = siteName(locale);

  return createPageMetadata({
    title: locale === "he" ? `תמונות, סרטונים וביקורות | ${name}` : `Фото, видео и отзывы | ${name}`,
    description:
      locale === "he"
        ? "תמונות מימי הולדת של מישניה ברחבי הארץ, סרטוני מופעים עם יותר מ־80 דמויות אהובות וביקורות של הורים על ההפעלות שלנו."
        : "Фото детских праздников Мишани по всему Израилю, видео шоу-программ с любимыми героями и отзывы родителей о работе аниматоров.",
    path: `/${locale}/gallery`,
    canonicalPath: `/${locale}/gallery`,
    locale,
  });
}

export default async function LocalizedGalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params;
  const locale: Locale = isLocale(localeParam) ? localeParam : "ru";
  return (
    <>
      <GalleryContent locale={locale} />
      <SiteFooter locale={locale} />
    </>
  );
}
