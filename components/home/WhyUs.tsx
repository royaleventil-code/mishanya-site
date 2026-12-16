import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import { AlbumPhoto } from "@/components/album/AlbumPhoto";
import { localePath, type Locale } from "@/lib/i18n";
import a from "@/components/album/album.module.css";
import s from "@/components/album/story.module.css";

export function WhyUs({ locale = "ru" }: { locale?: Locale }) {
  const he = locale === "he";
  return (
    <section className={s.team}>
      <div className={s.spread} data-album-list="">
        <div className={s.pile}>
          <figure>
            <AlbumPhoto id="family" locale={locale} sizes="(max-width:759px) 82vw, (min-width:1420px) 520px, 38vw" />
            <figcaption>{he ? "למזכרת!" : "На память!"}</figcaption>
          </figure>
          <AlbumPhoto id="host" locale={locale} sizes="(max-width:759px) 48vw, (min-width:1420px) 300px, 23vw" />
          <Image src="/album/bubble.webp" alt="" width={344} height={345} />
        </div>
        <div className={s.storyText}>
          <h2 className={a.sectionTitle}>{he ? "נעים להכיר, מישניה!" : "Знакомьтесь, Мишаня!"}</h2>
          {he ? (
            <>
              <p>מיכאל, שכולם קוראים לו מישניה, הקים את ״מישניה בארץ הפלאות״. יחד עם הצוות הוא כבר חגג <strong>יותר מ־10,000 אירועים</strong> ברחבי הארץ.</p>
              <p>יש ילדים שרצים לחבק את אלזה ויש כאלה שמעדיפים להסתכל מהצד בהתחלה. ספרו לנו מה הילד או הילדה שלכם אוהבים ונבחר יחד איך להתחיל את החגיגה.</p>
            </>
          ) : (
            <>
              <p>Так дети зовут Михаила, основателя «Мишани в Стране Чудес». Вместе с командой он провёл <strong>больше 10 000 праздников</strong> по всему Израилю.</p>
              <p>Кто-то с порога бежит обнимать Эльзу. А кому-то хочется сначала посмотреть из-за маминого плеча. Расскажите, какой у вас ребёнок, и вместе придумаем, с чего начать праздник.</p>
            </>
          )}
          <div className={s.actions}>
            <Link prefetch={false} className={a.primary} href={localePath(locale, "/gallery")}>
              <Play aria-hidden size={19} fill="currentColor" />{he ? "תמונות וסרטונים" : "Фото и видео"}
            </Link>
            <Link className={a.textLink} href={localePath(locale, "/about")}>{he ? "על הצוות" : "О команде"}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
