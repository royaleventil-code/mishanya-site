"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Snowflake, LayoutGrid, Drama, Puzzle, ScanFace } from "lucide-react";
import { Dialog } from "@/components/album/Dialog";
import { getDictionary } from "@/lib/dictionaries";
import { localePath, type Locale } from "@/lib/i18n";
import { getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";
import type { Gender } from "@/lib/types";
import m from "./album/market.module.css";
import s from "./album/album.module.css";

type Props = {
  locale?: Locale;
  queryString?: string;
  gender?: Gender;
  theme?: "light" | "dark";
  trigger?: (props: { open: boolean; onClick: () => void }) => ReactNode;
};

export function DevPriceMenu({ locale = "ru", theme = "light", gender, queryString = "", trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [preferred, setPreferred] = useState<Gender>();
  const [age, setAge] = useState<number>();
  const chosen = gender ?? preferred;
  const common = getDictionary(locale).common;
  const he = locale === "he";
  const show = () => { setAge(undefined); setPreferred(undefined); setOpen(true); };
  const close = () => setOpen(false);
  const forAge = (who: Gender, n: number) => localePath(locale, `/${who}/${n}`) + queryString;
  const all = localePath(locale, "/all");
  const label = (who: Gender) => who === "girl" ? (he ? "לילדה" : "Девочке") : (he ? "לילד" : "Мальчику");
  const shortcuts = [
    [LayoutGrid, common.allPrograms, all],
    [ScanFace, he ? "דמויות" : "Герои", all + "?category=heroes"],
    [Drama, he ? "מופעים" : "Шоу", all + "?category=shows"],
    [Puzzle, he ? "קווסטים מגיל 5" : "Квесты от 5 лет", localePath(locale, "/quests")],
  ] as const;

  return (
    <>
      {trigger ? trigger({ open, onClick: show }) : (
        <button type="button" className={s.pick} data-theme={theme} aria-haspopup="dialog" aria-expanded={open} onClick={show}>
          {common.prices}<ChevronDown size={16} aria-hidden />
        </button>
      )}
      {open && (
        <Dialog variant="picker" locale={locale} label={common.pricesDialogTitle} close={close}>
          <div className={m.picker}>
            <h2>{gender ? label(gender) : (he ? "בוחרים חגיגה" : "Подобрать праздник")}</h2>
            <p aria-live="polite">{age ? (he ? "למי חוגגים?" : "Кому выбираем праздник?") : (he ? "איזה גיל חוגגים?" : "Сколько лет исполняется?")}</p>
            <div className={m.ages} role="group" aria-label={common.chooseChildAge}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map(n => chosen ? (
                <Link key={n} prefetch={false} href={forAge(chosen, n)} onClick={close}>{n}</Link>
              ) : (
                <button key={n} type="button" aria-pressed={age === n} onClick={() => setAge(n)}>{n}</button>
              ))}
            </div>
            {!gender && <div className={m.choices} aria-live="polite">
              {(["girl", "boy"] as const).map(who => {
                const content = <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/album/characters/${who === "girl" ? "elsa" : "sonic-costume"}-216.webp`} width="56" height="70" alt="" />
                  <span>{label(who)}</span><ArrowRight size={16} aria-hidden />
                </>;
                return age ? (
                  <Link key={who} prefetch={false} href={forAge(who, age)} onClick={close}>{content}</Link>
                ) : (
                  <button key={who} type="button" onClick={() => setPreferred(preferred === who ? undefined : who)} aria-pressed={preferred === who}>{content}</button>
                );
              })}
            </div>}
            <nav className={m.shortcuts} aria-label={common.pricesDialogTitle}>
              {shortcuts.map(([Icon, text, url]) => (
                <a key={url} href={url} onClick={close}><Icon size={20} aria-hidden />{text}</a>
              ))}
            </nav>
            <div className={m.foot}>
              <Link href={localePath(locale, "/holiday/new-year")} onClick={close}>
                <Snowflake size={18} aria-hidden />{common.newYearPrograms}
              </Link>
              <a href={whatsappLink(getWhatsAppMessages(locale).default)} target="_blank" rel="noreferrer">
                {common.writeWhatsapp}
              </a>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
