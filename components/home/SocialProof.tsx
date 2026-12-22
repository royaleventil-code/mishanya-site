import Link from "next/link";
import { Heart } from "lucide-react";
import { FACEBOOK_REVIEWS_URL, GOOGLE_PLACE_URL, facebookReviews, googleReviews } from "@/lib/google-reviews";
import { localePath, type Locale } from "@/lib/i18n";
import a from "@/components/album/album.module.css";
import s from "@/components/album/story.module.css";

const excerpts = [
  {
    name: "Евгения Волкова",
    ru: "Все дети не могли оторваться от Мишани и Машуни ни на секунду (а их было не мало)!",
    he: "כל הילדים לא יכלו להיפרד ממישניה וממשוניה אפילו לרגע (והיו לא מעט ילדים)!",
  },
  {
    name: "Наталья Манашерова",
    ru: "Вы осуществили мечту моей доченьки и сделали самый крутой день рождения",
    he: "הגשמתם לבת שלי חלום ועשיתם לה את יום ההולדת הכי מדהים",
  },
];

export function SocialProof({ locale = "ru" }: { locale?: Locale }) {
  const he = locale === "he";
  return (
    <section id="reviews" className={s.reviews}>
      <div className={a.wrap}>
        <h2 className={a.title} data-album-enter="">{he ? "מה מספרים ההורים?" : "Что говорят родители"}</h2>
        <div className={s.notes} data-album-list="">
          {excerpts.map(item => (
            <figure key={item.name}>
              <blockquote cite="/proof/girls-4-6/page-17.webp">
                {he ? `״${item.he}״` : `«${item.ru}»`}
              </blockquote>
              <figcaption><Heart aria-hidden size={22} /><bdi lang="ru">{item.name}</bdi></figcaption>
            </figure>
          ))}
        </div>
        {he && <p className={s.translation}>קטעים מתוך המלצות הורים, בתרגום מרוסית.</p>}
        <div className={s.reviewLinks}>
          <a href="/proof/girls-4-6/page-17.webp" target="_blank" rel="noreferrer">
            {he ? "למקור ברוסית" : "Читать целиком"}
          </a>
          <Link href={localePath(locale, "/gallery") + "#reviews"} prefetch={false}>
            {he ? "עוד המלצות" : "Ещё отзывы родителей"}
          </Link>
          <a href={GOOGLE_PLACE_URL} target="_blank" rel="noreferrer">{googleReviews[locale].cta}</a>
          <a href={FACEBOOK_REVIEWS_URL} target="_blank" rel="noreferrer">{facebookReviews[locale].cta}</a>
        </div>
      </div>
    </section>
  );
}
