import { Star } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { FACEBOOK_REVIEWS_URL, GOOGLE_PLACE_URL, facebookReviews, googleReviews } from "@/lib/google-reviews";
import s from "./album.module.css";

export function Rating({ locale }: { locale: Locale }) {
  const reviews = googleReviews[locale];
  const facebook = facebookReviews[locale];
  return (
    <div className={s.ratings}>
      <a className={s.rating} href={GOOGLE_PLACE_URL} target="_blank" rel="noreferrer" aria-label={reviews.summary}>
        <span className={s.stars} aria-hidden>
          {[1,2,3,4,5].map(n => <Star key={n} size={20} fill="currentColor" />)}
        </span>
        <span><bdi dir="ltr">{reviews.score}</bdi> · {reviews.caption}</span>
      </a>
      <a className={`${s.rating} ${s.ratingFacebook}`} href={FACEBOOK_REVIEWS_URL} target="_blank" rel="noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.8-4.67 4.54-4.67 1.32 0 2.7.24 2.7.24v2.96h-1.52c-1.5 0-1.96.93-1.96 1.88V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12Z" />
        </svg>
        <span><bdi dir="ltr">{facebook.score}</bdi> {facebook.caption}</span>
      </a>
    </div>
  );
}
