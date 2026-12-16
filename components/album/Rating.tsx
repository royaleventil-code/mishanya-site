import { Star } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { GOOGLE_PLACE_URL, googleReviews } from "@/lib/google-reviews";
import s from "./album.module.css";

export function Rating({ locale }: { locale: Locale }) {
  const reviews = googleReviews[locale];
  return (
    <a className={s.rating} href={GOOGLE_PLACE_URL} target="_blank" rel="noreferrer" aria-label={reviews.summary}>
      <span className={s.stars} aria-hidden>
        {[1,2,3,4,5].map(n => <Star key={n} size={20} fill="currentColor" />)}
      </span>
      <span><bdi dir="ltr">{reviews.score}</bdi> · {reviews.caption}</span>
    </a>
  );
}
