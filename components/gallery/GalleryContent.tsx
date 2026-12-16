"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Expand, Image as PhotoIcon, MessageCircle, Play, Plus } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { AlbumPhoto, album, type AlbumPhotoId } from "@/components/album/AlbumPhoto";
import { useAlbumNavigation } from "@/components/album/useAlbumNavigation";
import { PhotoSwap } from "@/components/album/PhotoSwap";
import { Dialog } from "@/components/album/Dialog";
import { FinalCta } from "@/components/home/FinalCta";
import { LiteYouTube } from "@/components/LiteYouTube";
import { EVENT_VIDEOS, formatVideoDuration, resolveVideoId, videoWatchUrl } from "@/data/event-videos";
import {
  BOYS_4_5_PROOF,
  BOYS_6_10_PROOF,
  GIRLS_4_6_PROOF,
  GIRLS_7_10_PROOF,
  KIDS_1_3_PROOF,
  type ProofImage,
  type ProofLinkImage,
} from "@/data/social-proof";
import { localePath, type Locale } from "@/lib/i18n";
import { GOOGLE_PLACE_URL, googleReviews } from "@/lib/google-reviews";
import { localizeProofImageAlt, localizeProofLinkLabel } from "@/lib/page-copy";
import a from "@/components/album/album.module.css";
import s from "./gallery.module.css";

const YT_CHANNEL = "https://www.youtube.com/channel/UCo189jVSku-2H_0Rgrw9JCw";
const INSTAGRAM = "https://www.instagram.com/show.mishanya/";
const PROOF_SETS = [
  KIDS_1_3_PROOF,
  BOYS_4_5_PROOF,
  BOYS_6_10_PROOF,
  GIRLS_4_6_PROOF,
  GIRLS_7_10_PROOF,
];

// All real event-photo collages from every age/segment, de-duplicated by src.
const GALLERY: ProofImage[] = dedupe(PROOF_SETS.flatMap((set) => set.gallery));
// Real review screenshots (keep their Facebook links + hotspots intact).
const REVIEWS: ProofLinkImage[] = dedupe(PROOF_SETS.flatMap((set) => set.reviews));
// Real video pages with clickable YouTube hotspots.
const MEDIA: ProofLinkImage[] = dedupe(PROOF_SETS.flatMap((set) => set.media));

function dedupe<T extends { src: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.src)) return false;
    seen.add(item.src);
    return true;
  });
}

const photos: AlbumPhotoId[] = [
  "gold", "hero", "family", "dance", "parade", "cake", "bubbles", "foam", "dogs", "host", "hug",
  "highfive", "team", "mascot", "band", "club", "science",
];
const posters: Partial<Record<string, AlbumPhotoId>> = {
  "bubbles-show": "bubbles", "circus-poodles": "dogs", "mascots-welcome": "mascot",
};

export default function GalleryContent({ locale = "ru" }: { locale?: Locale }) {
  const he = locale === "he";
  const [expanded, setExpanded] = useState(false);
  const [index,setIndex] = useState<number | null>(null);
  const step = (by: number) => setIndex(current => ((current ?? 0) + by + photos.length) % photos.length);
  const navigation = useAlbumNavigation(locale, step);
  const photo = index !== null ? photos[index] : undefined;
  const label = (id: AlbumPhotoId) => album[id][he ? 2 : 1];

  return (
    <>
      <PublicHeader locale={locale} />
      <main id="main" className={[a.home, s.gallery].join(" ")}>
        <section className={s.intro}>
          <div className={a.wrap}>
            <h1 className={a.title} data-album-enter="">{he ? "רגעים מהחגיגות" : "Праздники в кадре"}</h1>
            <nav aria-label={he ? "גלריה" : "Галерея"} className={s.links}>
              <a href="#photos"><PhotoIcon size={19} aria-hidden />{he ? "תמונות" : "Фотографии"}</a>
              <a href="#videos"><Play size={17} fill="currentColor" aria-hidden />{he ? "סרטונים" : "Видео"}</a>
              <a href="#reviews"><MessageCircle size={19} aria-hidden />{he ? "המלצות" : "Отзывы"}</a>
            </nav>
            <div id="photos" className={s.wall} data-album-list="">
              {photos.slice(0, expanded ? photos.length : 5).map((id, i) => (
                <button key={id} type="button" onClick={() => setIndex(i)} aria-label={label(id)} aria-haspopup="dialog">
                  <AlbumPhoto id={id} locale={locale} priority={i === 0}
                    sizes={i === 0 ? "(max-width:759px) 92vw, (min-width:1487px) 690px, 47vw" : "(max-width:759px) 44vw, (min-width:1487px) 335px, 23vw"} />
                  <span><Expand size={18} aria-hidden /></span>
                </button>
              ))}
            </div>
            {!expanded && (
              <button type="button" className={s.more} onClick={() => setExpanded(true)}>
                <Plus size={19} aria-hidden />{he ? "לכל התמונות" : "Показать все фотографии"}
              </button>
            )}
            {photo && index !== null && (
              <Dialog label={label(photo)} wide locale={locale} navigation={navigation} close={() => setIndex(null)}>
                <div className={s.viewer}>
                  <span dir="ltr">{index + 1} / {photos.length}</span>
                  <PhotoSwap photo={photo} className={s.frame}>
                    {id => <AlbumPhoto id={id} locale={locale} sizes="(max-width:920px) 90vw, 832px" priority />}
                  </PhotoSwap>
                  <div className={a.controls}>
                    <button type="button" onClick={() => step(-1)} aria-label={he ? "תמונה קודמת" : "Предыдущее фото"}><ArrowLeft aria-hidden /></button>
                    <p aria-live="polite">{label(photo)}</p>
                    <button type="button" onClick={() => step(1)} aria-label={he ? "התמונה הבאה" : "Следующее фото"}><ArrowRight aria-hidden /></button>
                  </div>
                </div>
              </Dialog>
            )}
          </div>
        </section>
        <section className={s.video} id="videos">
          <div className={a.wrap}>
            <h2 className={a.sectionTitle} data-album-enter="">{he ? "רוצים לראות איך זה נראה?" : "А вот как это было"}</h2>
            <div className={s.movies} data-album-list="">
              {EVENT_VIDEOS.filter(item => posters[item.id]).map(item => {
                const id = resolveVideoId(item, locale);
                return (
                  <article key={item.id}>
                    <LiteYouTube videoId={id} title={item.title[locale]} duration={formatVideoDuration(item.durationSeconds)}
                      poster={`/album/${posters[item.id]}-832.webp`} watchUrl={item.embeddable ? undefined : videoWatchUrl(id)} />
                    <h3>{item.title[locale]}</h3>
                    <a href={videoWatchUrl(id)} target="_blank" rel="noreferrer">
                      {he ? "לצפייה ביוטיוב" : "Открыть на YouTube"}
                    </a>
                  </article>
                );
              })}
            </div>
            <div className={s.links}>
              <Link href={localePath(locale, "/videos")}>{he ? "כל הסרטונים" : "Все видео"}</Link>
              <a href={YT_CHANNEL} target="_blank" rel="noreferrer">YouTube</a>
              <a href={INSTAGRAM} target="_blank" rel="noreferrer">Instagram</a>
            </div>
          </div>
        </section>
        <section className={s.reviews} id="reviews">
          <div className={a.wrap}>
            <h2 className={a.sectionTitle} data-album-enter="">{he ? "המלצות של הורים" : "Отзывы родителей"}</h2>
            <p>{he ? "צילומי מסך של ההמלצות המקוריות ברוסית" : "Скриншоты из семейного архива «Мишани»"}</p>
            <div className={s.reel} data-album-enter="" tabIndex={0} role="region" aria-label={he ? "המלצות" : "Лента отзывов"}>
              {REVIEWS.map(item => (
                <div key={item.src}>
                  <ReviewTile item={item} locale={locale} />
                  <a href={item.src} target="_blank" rel="noreferrer">{he ? "הגדלה" : "Открыть крупно"}</a>
                </div>
              ))}
            </div>
            <a className={a.primary} href={GOOGLE_PLACE_URL} target="_blank" rel="noreferrer">{googleReviews[locale].cta}</a>
          </div>
        </section>
        <div className={[a.wrap,s.archive].join(" ")}>
          <details>
            <summary>{he ? "אלבומי תמונות נוספים" : "Ещё альбомы с праздников"}<ChevronDown aria-hidden /></summary>
            <div>
              {GALLERY.map(item => (
                <a key={item.src} href={item.src} target="_blank" rel="noreferrer">
                  <Image src={item.src} alt={localizeProofImageAlt(locale, "gallery", item.alt)} width={837} height={1482} />
                </a>
              ))}
            </div>
          </details>
          <details>
            <summary>{he ? "ארכיון הסרטונים" : "Архив видеопрограмм"}<ChevronDown aria-hidden /></summary>
            <div>{MEDIA.map(item => <MediaTile key={item.src} item={item} locale={locale} />)}</div>
          </details>
        </div>
        <FinalCta locale={locale} />
      </main>
    </>
  );
}

function ReviewTile({
  item,
  locale,
}: {
  item: ProofLinkImage;
  locale: Locale;
}) {
  // A whole-tile link if a single Facebook link is attached; otherwise overlay hotspots.
  const activeLinks = item.links?.filter((link) => link.href) ?? [];
  const activeHotspots = item.hotspots?.filter((h) => h.href) ?? [];
  const wholeLink =
    activeLinks.length > 0 && activeHotspots.length === 0 ? activeLinks[0] : undefined;

  const tile = (
    <div
      className="relative aspect-[837/1482] w-[min(77vw,310px)] shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-zinc-100 shadow-[var(--shadow-card)] ring-1 ring-black/[0.04] sm:w-[310px]"
    >
      <Image
        src={item.src}
        alt={localizeProofImageAlt(locale, "review", item.alt)}
        fill
        sizes="310px"
        className="object-cover"
      />
      {activeHotspots.map((hotspot) => (
        <a
          key={hotspot.label}
          href={hotspot.href}
          target="_blank"
          rel="noreferrer"
          aria-label={localizeProofLinkLabel(locale, hotspot.label)}
          title={localizeProofLinkLabel(locale, hotspot.label)}
          className="absolute rounded-lg focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-boy)]"
          style={{
            left: `${hotspot.rect.left}%`,
            top: `${hotspot.rect.top}%`,
            width: `${hotspot.rect.width}%`,
            height: `${hotspot.rect.height}%`,
          }}
        />
      ))}
    </div>
  );

  if (wholeLink) {
    return (
      <a
        href={wholeLink.href}
        target="_blank"
        rel="noreferrer"
        aria-label={localizeProofLinkLabel(locale, wholeLink.label)}
        title={localizeProofLinkLabel(locale, wholeLink.label)}
        className="shrink-0 transition active:scale-[0.98]"
      >
        {tile}
      </a>
    );
  }

  return tile;
}

function MediaTile({
  item,
  locale,
}: {
  item: ProofLinkImage;
  locale: Locale;
}) {
  const activeHotspots = item.hotspots?.filter((h) => h.href) ?? [];

  return (
    <figure
      className="relative aspect-[837/1482] overflow-hidden rounded-[var(--radius-card)] bg-zinc-100 shadow-[var(--shadow-card)] ring-1 ring-black/[0.04]"
    >
      <Image
        src={item.src}
        alt={localizeProofImageAlt(locale, "media", item.alt)}
        fill
        sizes="(min-width: 640px) 33vw, 50vw"
        className="object-cover"
      />
      {activeHotspots.map((hotspot) => (
        <a
          key={hotspot.label}
          href={hotspot.href}
          target="_blank"
          rel="noreferrer"
          aria-label={localizeProofLinkLabel(locale, hotspot.label)}
          title={localizeProofLinkLabel(locale, hotspot.label)}
          className="absolute rounded-lg focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-girl)]"
          style={{
            left: `${hotspot.rect.left}%`,
            top: `${hotspot.rect.top}%`,
            width: `${hotspot.rect.width}%`,
            height: `${hotspot.rect.height}%`,
          }}
        />
      ))}
    </figure>
  );
}
