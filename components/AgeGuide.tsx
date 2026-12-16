import { ChevronDown } from "lucide-react";
import { BidiText } from "./BidiText";
import type { AgeGuideData } from "@/data/age-guide";
import type { Locale } from "@/lib/i18n";
import a from "./album/album.module.css";
import s from "./album/story.module.css";

// The age route supplies the matching FAQPage markup.
export function AgeGuide({ locale = "ru", data }: { locale?: Locale; data: AgeGuideData }) {
  return (
    <section className={s.answers}>
      <h2 className={a.sectionTitle}><BidiText locale={locale}>{data.guideTitle}</BidiText></h2>
      <p><BidiText locale={locale}>{data.guide}</BidiText></p>
      <h3 className="my-5 text-xl font-black"><BidiText locale={locale}>{data.faqTitle}</BidiText></h3>
      {data.faq.map(item => (
        <details key={item.q}>
          <summary><BidiText locale={locale}>{item.q}</BidiText><ChevronDown aria-hidden /></summary>
          <p><BidiText locale={locale}>{item.a}</BidiText></p>
        </details>
      ))}
    </section>
  );
}
