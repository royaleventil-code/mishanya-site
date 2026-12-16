import Image from "next/image";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getDictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { WA_DISPLAY, WA_NUMBER, getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";
import a from "@/components/album/album.module.css";
import s from "@/components/album/story.module.css";

export function FinalCta({ locale = "ru" }: { locale?: Locale }) {
  const he = locale === "he";
  return (
    <section className={s.final}>
      <div className={a.wrap} data-album-enter="">
        <Image src="/album/daisy.webp" alt="" width={396} height={390} />
        <Image src="/album/crown.webp" alt="" width={440} height={306} />
        <h2 className={a.sectionTitle}>{he ? "מתי חוגגים?" : "Когда у вас праздник?"}</h2>
        <p className={s.contactText}>
          {he ? "כתבו לנו מה הגיל, באיזה יישוב ומתי. נבדוק את התאריך ונציע תוכניות מתאימות."
            : "Напишите возраст ребёнка, город и дату. Проверим, кто свободен, и предложим подходящие программы."}
        </p>
        <div className={s.actions}>
          <a className={a.primary} href={whatsappLink(getWhatsAppMessages(locale).default)} target="_blank" rel="noreferrer">
            <WhatsAppIcon size={23} />{getDictionary(locale).common.writeWhatsapp}
          </a>
          <a href={`tel:+${WA_NUMBER}`} dir="ltr" className={a.textLink}>{WA_DISPLAY}</a>
        </div>
      </div>
    </section>
  );
}
