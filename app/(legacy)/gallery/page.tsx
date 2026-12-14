import GalleryContent from "@/components/gallery/GalleryContent";
import { SiteFooter } from "@/components/home/SiteFooter";
import { createPageMetadata, SITE_NAME } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: `Фото, видео и отзывы | ${SITE_NAME}`,
  description:
    "Фото детских праздников Мишани по всему Израилю, видео шоу-программ с любимыми героями и отзывы родителей о работе аниматоров.",
  path: "/gallery",
  canonicalPath: "/ru/gallery",
});

export default function GalleryPage() {
  return (
    <>
      <GalleryContent />
      <SiteFooter />
    </>
  );
}
