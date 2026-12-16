import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { localePath, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import a from "@/components/album/album.module.css";
import s from "@/components/album/story.module.css";

export function Faq({ locale = "ru", catalog = false }: { locale?: Locale; catalog?: boolean }) {
  const dict = getDictionary(locale);
  const { title, items } = catalog ? dict.catalog.faq : dict.home.faq;
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <section id="faq" className={s.answers} data-album-enter="next">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }} />
      <h2 className={a.sectionTitle}>{title}</h2>
      {items.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}<ChevronDown aria-hidden /></summary>
          <p>{a}</p>
        </details>
      ))}
      <Link href={localePath(locale,"/faq")}>{locale === "he" ? "לכל השאלות והתשובות" : "Все вопросы и ответы"}</Link>
    </section>
  );
}
