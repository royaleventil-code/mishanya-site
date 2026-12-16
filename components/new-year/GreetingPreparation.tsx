import { Fragment } from "react";
import { BookOpen, Camera, ChevronDown } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { counts, photoLimit, photoSlots } from "@/shared/ded-moroz";
import s from "./video-greeting.module.css";

const bookEntries = {
  ru: [
    { title: "Строчка для волшебной книги", text: "Дед Мороз расскажет об увлечении или успехе ребёнка. Напишите об этом одну фразу. Например, «Соня научилась плавать без нарукавников»." },
    { title: "Две записи в книгу", text: "Напишите по одной фразе о каждом ребёнке. Расскажите об увлечении или маленькой победе за этот год." },
    { title: "Общая запись в книгу", text: "Подготовьте одну общую запись для всех троих. Например, «Мы так гордимся вашей дружбой!»" },
    { title: "Книга с фотографиями", text: "На страницах книги появятся фотографии детей. Для четверых отдельный текст писать не нужно." },
  ],
  he: [
    { title: "שורה לספר הקסמים", text: "ספרו לדד מורוז במשפט אחד על תחביב או הישג של הילד או הילדה. למשל, ״סוניה למדה לשחות בלי מצופים״." },
    { title: "שתי שורות לספר", text: "כתבו משפט קצר על כל אחד מהילדים. אפשר לספר על תחביב אהוב או על משהו חדש שלמדו השנה." },
    { title: "שורה אחת לשלושתם", text: "הכינו משפט משותף לשלושת הילדים. למשל, ״אנחנו גאים בכם על העזרה שלכם זה לזה!״" },
    { title: "ספר עם תמונות", text: "בספר הקסמים יופיעו תמונות הילדים. כשמשתתפים ארבעה ילדים אין צורך להכין טקסט נוסף." },
  ],
};

export function GreetingPreparation({ locale, price }: { locale: Locale; price: number }) {
  const he = locale === "he";
  const maxMB = photoLimit / (1024 * 1024);
  return <section id="prepare" aria-labelledby="prepare-title">
    <h2 id="prepare-title">{he ? "מה להכין?" : "Что подготовить"}</h2>
    <p className={s.prepIntro}>
      {he
        ? <><strong><bdi>{price} ₪</bdi> לסרטון אחד לעד ארבעה ילדים.</strong> דד מורוז יפנה לכל אחד מהם בשמו.</>
        : <><strong>{price} ₪ за один ролик для 1–4 детей.</strong> Дед Мороз назовёт каждого по имени.</>}
    </p>
    <fieldset className={s.picker}>
      <legend>{he ? "כמה ילדים משתתפים בסרטון?" : "Сколько детей поздравляем?"}</legend>
      {/* Native radios work before hydration and don't depend on the order form's JavaScript. */}
      <div className={s.choices}>
        {counts.map((count, index) => {
          const single = count === 1;
          const total = photoSlots(Array.from({ length: count }, () => ({ name: "" }))).length;
          const entry = bookEntries[locale][index];
          const id = `greeting-for-${count}`;
          return <Fragment key={count}>
            <input id={id} type="radio" name="greeting-children" defaultChecked={single} aria-controls={id + "-list"} />
            <label htmlFor={id}>
              <b>{count}</b>{" "}{he ? (single ? "ילד" : "ילדים") : (single ? "ребёнок" : "ребёнка")}
            </label>
            <div id={id + "-list"} className={s.materials}>
              <div>
                <Camera size={21} aria-hidden />
                <div>
                  <h3>{total} {he ? "תמונות" : total === 5 ? "фотографий" : "фотографии"}</h3>
                  <p>{he
                    ? (single ? "תמונת פנים, תמונה בזמן פעילות אהובה, עוד תמונה של הילד או הילדה ותמונה משפחתית לרוחב." : "תמונת פנים נפרדת של כל ילד ותמונה משפחתית אחת לרוחב.")
                    : (single ? "Портрет, фото за любимым занятием, ещё один снимок ребёнка и горизонтальное семейное фото." : "По одному портрету каждого ребёнка и одно горизонтальное семейное фото.")}</p>
                  <details>
                    <summary>{he ? "אילו תמונות מתאימות?" : "Какие фото подойдут?"}<ChevronDown size={15} aria-hidden /></summary>
                    <p>{he
                      ? <>{single ? "שתי התמונות הראשונות צריכות להיות אנכיות או מרובעות." : "תמונות הפנים צריכות להיות אנכיות או מרובעות."} אפשר להעלות קובצי <bdi>JPG, PNG</bdi> או HEIC עד <bdi>{maxMB} MB</bdi> לתמונה. לפחות 800 פיקסלים בצד הקצר.</>
                      : <>{single ? "Первые два снимка" : "Портреты"} — вертикальные или квадратные. JPG, PNG или HEIC, от 800 пикселей по короткой стороне, до {maxMB} МБ за фото.</>}</p>
                  </details>
                </div>
              </div>
              <div>
                <BookOpen size={21} aria-hidden />
                <div><h3>{entry.title}</h3><p>{entry.text}</p></div>
              </div>
            </div>
          </Fragment>;
        })}
      </div>
    </fieldset>
  </section>;
}
