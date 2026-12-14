import AboutContent from "@/components/about/AboutContent";
import { SiteFooter } from "@/components/home/SiteFooter";
import { createPageMetadata, SITE_NAME } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: `О нас | ${SITE_NAME}`,
  description:
    "Команда «Мишаня в Стране Чудес» провела более 10 000 детских праздников за 11 лет в Израиле. Познакомьтесь с ведущими, которые работают на русском и иврите.",
  path: "/about",
  canonicalPath: "/ru/about",
});

export default function AboutPage() {
  return (
    <>
      <AboutContent />
      <SiteFooter />
    </>
  );
}
