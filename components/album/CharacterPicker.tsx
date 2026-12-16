"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Minus, Plus, Search, X } from "lucide-react";
import { searchKey } from "@/lib/catalog-search";
import { localePath, type Locale } from "@/lib/i18n";
import { ProgramCoverImage } from "@/components/ProgramCoverImage";
import { Dialog } from "./Dialog";
import { useAlbumNavigation } from "./useAlbumNavigation";
import { useResultMotion } from "./useAlbumMotion";
import { PhotoSwap } from "./PhotoSwap";
import m from "./market.module.css";
import a from "./album.module.css";
import s from "./story.module.css";

type Character = { id: string; name: string; kind: "costume" | "mascot"; ruOnly: boolean; search: string;
  count: number; options: { id: string; featured: boolean }[];
};
type Summary = { title: string; price: string; duration: string; cover?: string };

// The grid uses isolated portraits. The dialog keeps the full costume photos.
const portraitImages: Record<string, string> = { "sonic-costume": "sonic-cutout", sky: "sky-cutout" };

function portraitSize(id: string) {
  if (id === "marvel") return { width: 256, height: 384 };
  return { width: id === "pikachu-mascot" ? 391 : 440, height: 660 };
}

export function CharacterPicker({ locale, heroes, programs }: { locale: Locale; heroes: Character[]; programs: Record<string, Summary> }) {
  const he = locale === "he";
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const [index, setIndex] = useState<number | null>(null);
  const text = searchKey(query);
  const matches = text ? heroes.filter(h => h.search.includes(text)) : heroes;
  const visible = text || all ? matches : matches.slice(0, 6);
  const people = useResultMotion(visible.map(h => h.id).join(" "));
  const selected = index !== null ? matches[index] : undefined;
  const destination = selected ? `${localePath(locale, "/all")}?hero=${encodeURIComponent(selected.id)}` : "";
  const step = (by: number) => setIndex(i => ((i ?? 0) + by + matches.length) % matches.length);
  const navigation = useAlbumNavigation(locale, step);
  const kind = (h: Character) => h.kind === "mascot" ? (he ? "בובת ענק" : "Ростовая кукла") : (he ? "מנחה בתחפושת" : "Ведущий в костюме");
  const placeholder = he ? "חיפוש לפי שם הדמות" : "Найти героя по имени";
  const shortName = (h: Character) => h.id === "sonic-costume" ? (he ? "סוניק" : "Соник")
    : h.id === "unicorn-mascot" ? (he ? "חד-קרן" : "Единорожка") : h.name;
  const clear = () => { setAll(false); setQuery(""); };
  return (
    <section id="heroes" className={s.characters}>
      <div className={a.wrap}>
        <div className={s.charTop} data-album-enter="">
          <div>
            <h2 className={a.sectionTitle}>{he ? "את מי מזמינים לחגיגה?" : "Кого позовём на праздник?"}</h2>
            <p>{he ? "בחרו דמות ותראו באילו תוכניות אפשר לפגוש אותה." : "Нажмите на героя, чтобы узнать, в каких программах он участвует."}</p>
          </div>
          <div className={s.search}>
            <Search aria-hidden size={21} />
            <input type="search" value={query} maxLength={50} aria-label={placeholder} placeholder={placeholder}
              onChange={e => setQuery(e.target.value)} />
            {query && <button type="button" aria-label={he ? "ניקוי החיפוש" : "Очистить поиск"} onClick={clear}><X size={20} aria-hidden /></button>}
          </div>
        </div>
        <div className="sr-only" role="status">{he ? `נמצאו ${matches.length} דמויות` : `Героев найдено: ${matches.length}`}</div>
        <div ref={people} className={s.people} data-album-list="">
          {visible.map((h, i) => (
            <button type="button" key={h.id} aria-haspopup="dialog" aria-label={`${h.name} ${kind(h)}`} onClick={() => setIndex(i)}>
              <span className={s.portrait} data-id={h.id} data-kind={h.kind}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/album/characters/${portraitImages[h.id] ?? h.id}-660.webp`}
                  {...portraitSize(h.id)} loading="lazy" decoding="async" alt="" draggable={false} />
              </span>
              <span>{shortName(h)}</span>
              <small>{!he && h.kind === "costume" ? "Аниматор" : kind(h)}</small>
            </button>
          ))}
        </div>
        {visible.length === 0 && <p className={s.missing}>{he ? "לא מצאתם את הדמות? נסו שם אחר." : "Такого героя не нашли. Попробуйте другое имя."}</p>}
        <div className={s.more}>
          {text ? (
            <button type="button" onClick={clear}>{he ? "ניקוי החיפוש" : "Очистить поиск"}<X size={18} aria-hidden /></button>
          ) : (
            <button type="button" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? (he ? "הצגה מצומצמת" : "Свернуть список") : (he ? `כל הדמויות (${heroes.length})` : `Все герои (${heroes.length})`)}
              {all ? <Minus aria-hidden size={19} /> : <Plus aria-hidden size={19} />}
            </button>
          )}
        </div>
        {selected && (
          <Dialog variant="portrait" locale={locale} label={selected.name} close={() => setIndex(null)} navigation={navigation}>
            <div className={m.portrait}>
              <p>{kind(selected)}</p>
              <div className={a.controls}>
                {matches.length > 1 && <button type="button" onClick={() => step(-1)} aria-label={he ? "הדמות הקודמת" : "Предыдущий герой"}><ArrowLeft aria-hidden /></button>}
                <PhotoSwap photo={selected.id} className={m.characterPhoto}>
                  {id => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/album/characters/${id}-660.webp`} {...portraitSize(id)} alt={id === selected.id ? selected.name : ""} draggable={false} />
                  )}
                </PhotoSwap>
                {matches.length > 1 && <button type="button" onClick={() => step(1)} aria-label={he ? "הדמות הבאה" : "Следующий герой"}><ArrowRight aria-hidden /></button>}
              </div>
              <h3 aria-live="polite">{selected.name}</h3>
              {selected.ruOnly && <p>{he ? "ברוסית בלבד" : "Только на русском языке"}</p>}
              <div className={m.preview}>
                {selected.options.map(({ id, featured }) => {
                  const p = programs[id];
                  return (
                    <Link key={id} href={`${destination}&program=${encodeURIComponent(id)}`} prefetch={false} onClick={() => setIndex(null)}>
                      {p.cover && <ProgramCoverImage src={p.cover} alt="" sizes="64px" />}
                      <span><b>{p.title}</b><small>{featured ? (he ? "דמות מרכזית" : "По теме героя") : (he ? "דמות לבחירה" : "Герой на выбор")} · {p.duration}</small></span>
                      <bdi>{p.price}</bdi>
                    </Link>
                  );
                })}
              </div>
              <Link href={destination} prefetch={false} className={m.full} onClick={() => setIndex(null)}>
                {he ? "לכל התוכניות עם הדמות" : "Все программы с героем"} ({selected.count})<ArrowRight size={18} aria-hidden />
              </Link>
            </div>
          </Dialog>
        )}
      </div>
    </section>
  );
}
