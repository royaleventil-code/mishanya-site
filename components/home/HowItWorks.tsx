import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import { getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";
import a from "@/components/album/album.module.css";
import s from "@/components/album/story.module.css";

export function HowItWorks({ locale = "ru" }: { locale?: Locale }) {
  const he = locale === "he";
  return (
    <section className={s.steps} data-album-enter="">
      <h2 className={a.sectionTitle}>{he ? "איך מתחילים?" : "С чего начать?"}</h2>
      <ol>
        <li><p>
          <Link href={localePath(locale, "/all")} prefetch={false}>{he ? "בחרו תוכנית" : "Выберите программу"}</Link>
          {he ? " לפי הגיל ומספר הילדים. בכרטיס תראו מה כלול במחיר." : " по возрасту и числу гостей. В карточке видно, что входит в цену."}
        </p></li>
        <li><p>
          <a href={whatsappLink(getWhatsAppMessages(locale).default)} target="_blank" rel="noreferrer">{he ? "כתבו לנו בוואטסאפ" : "Напишите в WhatsApp"}</a>
          {he ? " את התאריך והיישוב. נבדוק מי פנוי ונסכם את הפרטים." : " дату и город. Проверим, кто свободен из команды, и согласуем детали."}
        </p></li>
        <li><p>
          {he ? "סגרנו תאריך? " : "Договорились о дате? "}
          <Link href={`/invite/create?lang=${locale}`} prefetch={false}>{he ? "צרו הזמנה" : "Сделайте приглашение"}</Link>
          {he ? " ושלחו קישור לחברים." : " и отправьте друзьям ссылку на праздник."}
        </p></li>
      </ol>
    </section>
  );
}
