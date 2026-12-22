"use client";

import { useId, useState } from "react";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { DevPriceMenu } from "@/components/DevPriceMenu";
import { BidiText } from "@/components/BidiText";
import type { Hero, AudienceContext, Program, SegmentId } from "@/lib/types";
import { localePath, type Locale } from "@/lib/i18n";
import { getLocalizedHeroes } from "@/lib/localized-data";
import { programsForHero } from "@/lib/hero-slots";
import { AlbumPhoto } from "./AlbumPhoto";
import m from "./market.module.css";
import { useResultMotion } from "./useAlbumMotion";
import { emptyCatalog, searchKey, writeCatalogQuery, type CatalogQuery } from "@/lib/catalog-search";
import a from "./album.module.css";
import s from "./catalog.module.css";

type Props = {
  locale: Locale;
  title: string;
  query: CatalogQuery;
  change: (query: CatalogQuery) => void;
  count: number;
  showQuests: boolean;
  requestedHero?: Hero;
  heroes: Hero[];
  segment: SegmentId;
  audience?: AudienceContext;
  available: Program[];
  advice?: { lead: string; body: string };
};

export function CatalogTools({ locale, title, query, change, count, showQuests, requestedHero, advice, heroes, segment, audience, available }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const id = useId();
  const he = locale === "he";
  const params = new URLSearchParams();
  writeCatalogQuery(params, query);
  const active = [query.spoken, query.place, query.guests, query.budget].filter(Boolean).length;
  const reset = he ? "איפוס" : "Сбросить";
  const placeholder = he ? "חיפוש תוכנית או מופע" : "Поиск по программе или шоу";
  const update = (values: Partial<CatalogQuery>) => change({ ...query, ...values });
  const numberField = (value: string, digits: number) => value.replace(/\D/g, "").replace(/^0+/, "").slice(0, digits);
  const ageLabel = he ? (advice ? "שינוי גיל" : "גיל") : (advice ? "Изменить" : "Возраст");
  const browsing = query.category === "heroes" && !query.hero;
  const shows = query.category === "shows";
  const regular = !query.category && !query.hero;
  const other = browsing ? new Map(getLocalizedHeroes(he ? "ru" : "he").map(h => [h.id, h.name])) : null;
  const key = searchKey(name);
  const matches = browsing ? heroes.filter(h =>
    [h.name, h.id, other?.get(h.id) ?? ""].some(label => searchKey(label).includes(key))
    && programsForHero(available, h.id, [h], segment, audience, query.spoken).length > 0
  ) : [];
  const directory = useResultMotion(matches.map(hero => hero.id).join(" "));
  const setCategory = (category: CatalogQuery["category"]) => {
    setName("");
    update({ category, hero: "", q: "", order: "" });
  };
  const qs = params.size ? "?" + params : "";
  const heroQuery = query.hero ? qs : "";
  const heading = audience ? title : browsing ? (he ? "בחירת דמות" : "Выберите героя")
    : requestedHero ? (he ? "תוכניות עם הדמות" : "Программы с героем")
    : shows ? (he ? "מופעים לילדים" : "Шоу для детей") : (he ? "הפעלות ליום הולדת ומחירים" : "Программы и цены");
  return (
    <div className={s.tools}>
      <div className={s.top} data-album-enter="">
        <h1 className={a.sectionTitle}><BidiText locale={locale}>{heading}</BidiText></h1>
        <DevPriceMenu locale={locale} queryString={qs} trigger={({ open, onClick }) => (
          <button className={s.age} type="button" onClick={onClick} aria-expanded={open} aria-haspopup="dialog">
            {ageLabel}<ChevronDown size={17} aria-hidden />
          </button>
        )} />
      </div>
      <nav className={m.categories} data-album-enter="next" aria-label={he ? "קטגוריות" : "Категории"}>
        {audience ? (
          <a href={localePath(locale, "/all")}>
            <span><AlbumPhoto id="parade" locale={locale} sizes="60px" decorative /></span>
            {he ? "הכול" : "Все"}
          </a>
        ) : (
          <button type="button" aria-pressed={regular} onClick={() => setCategory("")}>
            <span><AlbumPhoto id="parade" locale={locale} sizes="60px" decorative /></span>
            {he ? "הכול" : "Все"}
          </button>
        )}
        {(["girl","boy"] as const).map(gender => {
          const girl = gender === "girl";
          const content = <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span><img src={`/album/characters/${girl ? "elsa" : "sonic-costume"}-216.webp`} width="58" height="72" alt="" /></span>
            {girl ? (he ? "לילדה" : "Девочке") : (he ? "לילד" : "Мальчику")}
          </>;
          return audience?.age ? (
            <a key={gender} aria-current={audience.gender === gender && regular ? "page" : undefined}
              href={localePath(locale, `/${gender}/${audience.age}`) + heroQuery}>{content}</a>
          ) : (
            <DevPriceMenu key={gender} locale={locale} gender={gender} queryString={heroQuery} trigger={({ open, onClick }) => (
              <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={onClick}>{content}</button>
            )} />
          );
        })}
        <button type="button" aria-pressed={shows} onClick={() => setCategory("shows")}>
          <span><AlbumPhoto id="science" locale={locale} sizes="60px" decorative /></span>
          {he ? "מופעים" : "Шоу"}
        </button>
        <button type="button" aria-pressed={browsing || Boolean(query.hero)} onClick={() => setCategory("heroes")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span><img src="/album/characters/pikachu-mascot-216.webp" width="58" height="72" alt="" /></span>
          {he ? "דמויות" : "Герои"}
        </button>
      </nav>
      {browsing && <div className={m.characters}>
        <label className={s.search}>
          <Search size={19} aria-hidden />
          <input value={name} onChange={e => setName(e.target.value)} type="search" maxLength={50}
            aria-label={he ? "חיפוש דמות" : "Найти героя"} placeholder={he ? "חיפוש דמות" : "Найти героя по имени"} />
        </label>
        <div className={s.results}>
          <div role="status">{he ? `דמויות שנמצאו: ${matches.length}` : `Героев найдено: ${matches.length}`}</div>
          {(name || active > 0) && <button type="button" className={s.reset} onClick={() => {
            setName(""); change({ ...emptyCatalog, category: "heroes" });
          }}>{reset}</button>}
        </div>
        <div ref={directory} className={m.directory} data-album-list="">
          {matches.map(hero => (
            <button key={hero.id} type="button" onClick={() => update({ hero: hero.id, category: "" })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/album/characters/${hero.id}-216.webp`} width="120" height="150" alt="" loading="lazy" />
              <strong>{hero.name}</strong>
              <small>{hero.kind === "mascot" ? (he ? "בובת ענק" : "Ростовая кукла") : (he ? "מנחה בתחפושת" : "Ведущий в костюме")}</small>
            </button>
          ))}
        </div>
        {!matches.length && <p>{he ? "נסו שם אחר או שנו את הסינון." : "Попробуйте другое имя или измените фильтры."}</p>}
      </div>}
      {requestedHero && (
        <button className={s.heroChip} type="button" onClick={() => update({ hero: "", category: "" })}
          aria-label={(he ? "הסרה של " : "Убрать фильтр по герою ") + requestedHero.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/album/characters/${requestedHero.id}-216.webp`} alt="" width={41} height={51} />
          <span>{requestedHero.kind === "costume" ? (he ? "תחפושת" : "Ведущий") : (he ? "בובת ענק" : "Ростовая кукла")} · {requestedHero.name}</span>
          <X size={19} aria-hidden />
        </button>
      )}
      {!browsing && <>
      <div role="search" aria-label={placeholder} className={s.bar}>
        <label className={s.search}>
          <Search size={20} aria-hidden />
          <input type="search" aria-label={placeholder} maxLength={64} placeholder={he ? "חיפוש תוכנית" : "Найти программу"}
            value={query.q} onChange={e => update({ q: e.target.value })} />
        </label>
        <button type="button" className={s.toggle} aria-controls={id} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={19} aria-hidden /> : <SlidersHorizontal size={19} aria-hidden />}
          {he ? "סינון" : "Фильтры"}{active > 0 && <span>{active}</span>}
        </button>
      </div>
      <div className={s.filterDrawer} id={id} data-open={open} inert={!open}>
        <div className={s.fields}>
          <label>
            {he ? "מיקום" : "Место"}
            <select value={query.place} onChange={e => update({ place: e.target.value as CatalogQuery["place"] })}>
              <option value="">{he ? "הכול" : "Любое"}</option>
              <option value="indoor">{he ? "בפנים" : "В помещении"}</option>
              <option value="outdoor">{he ? "בחוץ" : "На улице"}</option>
            </select>
          </label>
          <label>
            {he ? "מספר הילדים" : "Сколько детей"}
            <input inputMode="numeric" autoComplete="off" placeholder={he ? "כמה?" : "Любое"} value={query.guests}
              onChange={e => update({ guests: numberField(e.target.value, 4) })} />
          </label>
          <label>
            {he ? "שפת ההפעלה" : "Язык"}
            <select value={query.spoken} onChange={e => update({ spoken: e.target.value as CatalogQuery["spoken"] })}>
              <option value="">{he ? "כל השפות" : "Любой"}</option>
              <option value="he">{he ? "עברית" : "Иврит"}</option>
              <option value="ru">{he ? "רוסית" : "Русский"}</option>
            </select>
          </label>
          <label>
            {he ? "מחיר בסיס עד ₪" : "Цена до, ₪"}
            <input inputMode="numeric" autoComplete="off" placeholder={he ? "ללא הגבלה" : "Без лимита"} value={query.budget}
              onChange={e => update({ budget: numberField(e.target.value, 5) })} />
          </label>
        </div>
      </div>
      <div className={s.results}>
        <div role="status" aria-live="polite">
          {count === 0 && showQuests ? (he ? "קווסטים" : "Квесты") : (he ? `תוכניות שנמצאו: ${count}` : `Программ: ${count}`)}
        </div>
        {active || query.q || query.order || query.hero ? (
          <button className={s.reset} type="button" onClick={() => change(emptyCatalog)}><RotateCcw size={15} aria-hidden />{reset}</button>
        ) : null}
        {count > 1 && <select aria-label={he ? "סדר התוכניות" : "Порядок программ"} value={query.order}
          onChange={e => update({ order: e.target.value === "price" ? "price" : "" })}>
          <option value="">{he ? "לפי המלצה" : "По умолчанию"}</option>
          <option value="price">{he ? "מהזול ליקר" : "Сначала дешевле"}</option>
        </select>}
      </div>
      {query.budget && <p className={s.budget}>{he ? "לפי מחיר התוכנית לפני תוספות." : "Показываем цены программ без дополнительных услуг."}</p>}
      </>}
      {advice && !browsing && (
        <details className={s.advice}>
          <summary>{he ? "מה מתאים לגיל הזה?" : "Что подойдёт в этом возрасте?"}</summary>
          <p>{advice.lead} {advice.body}</p>
        </details>
      )}
    </div>
  );
}
