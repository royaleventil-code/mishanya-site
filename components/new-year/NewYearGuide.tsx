import Link from "next/link";
import { CITIES, hasCityCopy } from "@/data/cities";
import { NEW_YEAR_PROGRAMS, NEW_YEAR_VIDEO_GREETING_ID, greetingTurnaround, newYearPath, newYearProgram } from "@/data/new-year";
import { localePath } from "@/lib/i18n";
import s from "./new-year.module.css";

// RU-only SEO block for /ru/holiday/new-year: «Дед Мороз на дом в Израиле».
// Every price and limit below is read from data/new-year.ts, nothing is typed by hand.

const rub = (n: number) => n.toLocaleString("ru-RU").replace(/\u00a0/g, " ");

// Keep "1 500 ₪" on one line in the visible price list.
const nb = (t: string) => t.replace(/(\d) (\d)/g, "$1\u00a0$2").replace(/ ₪/g, "\u00a0₪");

function optionLine(minutes: number | undefined, price: number, from?: boolean) {
  const time = minutes ? `${minutes} минут - ` : "";
  return `${time}${from ? "от " : ""}${rub(price)} ₪`;
}

function priceOf(id: string) {
  return newYearProgram(id)?.options ?? [];
}

export function newYearGuideFaqRu() {
  const solo = priceOf("ded-moroz");
  const pair = priceOf("ded-moroz-snegurochka");
  const olaf = priceOf("olaf");
  const grinch = priceOf("grinch");
  const greeting = priceOf(NEW_YEAR_VIDEO_GREETING_ID)[0];
  const bigGroup = [...olaf, ...grinch].find((o) => o.capacity?.ru === "до 30 детей");
  const smallCapacity = pair[0]?.capacity?.ru;
  return [
    {
      q: "Сколько стоит Дед Мороз на дом?",
      a: `Дед Мороз один: ${solo.map((o) => optionLine(o.minutes, o.price)).join(", ")}. Дед Мороз и Снегурочка: ${pair.map((o) => optionLine(o.minutes, o.price)).join(", ")}${smallCapacity ? ` (${smallCapacity})` : ""}. Программы с Олафом или Гринчем - от ${rub(Math.min(...olaf.map((o) => o.price), ...grinch.map((o) => o.price)))} ₪.`,
    },
    {
      q: "Подарки входят в стоимость?",
      a: "Нет. Вы выбираете и готовите подарки заранее, перед началом программы передаёте их нашим артистам, и Дед Мороз вручает их детям.",
    },
    {
      q: "Сколько детей может быть на празднике?",
      a: `Программа со Снегурочкой рассчитана на компанию ${smallCapacity ?? "до 10 детей"}.${bigGroup ? ` Для большой компании подойдут 90-минутные программы с Олафом или Гринчем - ${bigGroup.capacity?.ru}.` : ""}`,
    },
    {
      q: "Кто будет Дедом Морозом?",
      a: "Артист в полном костюме Деда Мороза. В программе с Гринчем Деда Мороза играет сам Мишаня, он ведёт её лично.",
    },
    {
      q: "Когда бронировать Деда Мороза на 31 декабря?",
      a: "Чем раньше, тем лучше: вечер 31 декабря расписан по часам, и удобное время разбирают первым. Если до праздника осталось мало времени, напишите в WhatsApp - проверим, что свободно.",
    },
    ...(greeting
      ? [{
          q: "Можно поздравить ребёнка, если приезд не получается?",
          a: `Да, есть именное видеопоздравление от Деда Мороза на русском: около 6 минут, для 1-4 детей, с вашими фото и названием города. Стоит ${rub(greeting.price)} ₪, готовим за ${greetingTurnaround.ru.replace("\u2013", "-")}.`,
        }]
      : []),
  ];
}

export function NewYearGuideRu() {
  const visits = NEW_YEAR_PROGRAMS.filter((p) => p.id !== NEW_YEAR_VIDEO_GREETING_ID);
  const greeting = newYearProgram(NEW_YEAR_VIDEO_GREETING_ID);
  const cities = CITIES.filter((c) => hasCityCopy("ru", c.id));
  const faq = newYearGuideFaqRu();
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  };

  return (
    <section className={s.guide} aria-labelledby="guide-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
      <h2 id="guide-title">Дед Мороз на дом в Израиле: цены и как проходит визит</h2>
      <p>
        Дед Мороз приезжает к вам домой или в зал и проводит программу на русском: знакомится с детьми,
        играет с ними, водит хоровод, разыгрывает зимнюю сказку и слушает стихи у ёлки. В конце он вручает подарки,
        которые вы приготовили заранее. Можно позвать одного Деда Мороза, добавить Снегурочку, Олафа или Гринча.
      </p>

      <h3>Цены 2026-2027</h3>
      <ul className={s.guidePrices}>
        {visits.map((p) => (
          <li key={p.id}>
            <Link href={newYearPath("ru", p.id)}>{p.name.ru}</Link>
            <span>{nb(p.options.map((o) => optionLine(o.minutes, o.price, o.from) + (o.capacity ? ` (${o.capacity.ru})` : "")).join(" · "))}</span>
          </li>
        ))}
        {greeting && (
          <li>
            <Link href={newYearPath("ru", greeting.id)}>{greeting.name.ru}</Link>
            <span>{nb(`${rub(greeting.options[0].price)} ₪ за ролик`)}</span>
          </li>
        )}
      </ul>

      <h3>Куда приезжаем</h3>
      <p>
        Работаем по всему Израилю. Вот города, где мы проводим праздники. Точную цену с учётом адреса назовём в WhatsApp.
      </p>
      <p className={s.guideCities}>
        {cities.map((c) => (
          <Link key={c.id} href={localePath("ru", `/city/${c.id}`)}>{c.copy.ru.name}</Link>
        ))}
      </p>

      <h3>Частые вопросы</h3>
      <dl className={s.guideFaq}>
        {faq.map((item) => (
          <div key={item.q}>
            <dt>{item.q}</dt>
            <dd>{item.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
