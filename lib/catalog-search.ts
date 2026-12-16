import type { Locale } from "./i18n";
import type { Hero, Location, Program } from "./types";

export type CatalogQuery = {
  category: "shows" | "heroes" | "";
  q: string;
  hero: string;
  guests: string;
  place: Location | "";
  spoken: "ru" | "he" | "";
  budget: string;
  order: "price" | "";
};

export const emptyCatalog: CatalogQuery = { category: "", q: "", hero: "", guests: "", place: "", spoken: "", budget: "", order: "" };

export function readCatalogQuery(params: URLSearchParams): CatalogQuery {
  const category = params.get("category");
  const place = params.get("place");
  const spoken = params.get("spoken");
  const hero = params.get("hero") ?? "";
  const guests = params.get("guests") ?? "";
  const budget = params.get("budget") ?? "";
  return {
    category: category === "shows" || category === "heroes" ? category : "",
    q: (params.get("q") ?? "").slice(0, 64),
    hero: /^[a-z0-9-]{1,48}$/.test(hero) ? hero : "",
    guests: /^[1-9]\d{0,3}$/.test(guests) ? guests : "",
    place: place === "indoor" || place === "outdoor" ? place : "",
    spoken: spoken === "he" || spoken === "ru" ? spoken : "",
    budget: /^[1-9]\d{0,4}$/.test(budget) ? budget : "",
    order: params.get("order") === "price" ? "price" : "",
  };
}

// Other URL parameters may carry a program, a quest, or campaign attribution.
export function writeCatalogQuery(params: URLSearchParams, query: CatalogQuery) {
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
}

export function searchKey(value: string) {
  return value.toLowerCase().replaceAll("ё", "е").replace(/[^\p{L}\p{N}]/gu, "");
}

// Keep a choice made on the homepage visible even when its normal position is beyond the preview.
export function findSlotHeroes(
  heroes: Hero[], selected: Hero | undefined, term: string, otherNames: Map<string, string>,
  limit: number,
) {
  if (term) return heroes.filter(hero => [hero.id, hero.name, otherNames.get(hero.id) ?? ""]
    .some(name => searchKey(name).includes(term)));
  const first = heroes.slice(0, limit);
  return selected && !first.includes(selected) ? [...first.slice(0, -1), selected] : first;
}

const shows = new Set(["chemistry", "circus", "magician", "neon", "tesla", "techno"]);

export function catalogMatches(program: Program, query: CatalogQuery, translatedTitle = "") {
  if (query.category === "shows" && !shows.has(program.id)) return false;
  if (program.maxKids !== null && program.maxKids < Number(query.guests)) return false;
  if (query.budget && program.priceFrom > Number(query.budget)) return false;
  const words = query.q.split(/\s+/).map(searchKey).filter(Boolean);
  if (!words.length) return true;
  // Old invitations and saved price lists still refer to this package by its former name.
  const alias = program.id === "super-heroes" ? "All Heroes Maxi" : "";
  const haystack = [program.title, translatedTitle, program.tagline, program.id, alias, ...program.includes]
    .filter(Boolean).map(part => searchKey(part!));
  return words.every(word => haystack.some(part => part.includes(word)));
}

// Only the choices relevant for planning go in the WhatsApp draft. Never paste the free-text search.
export function catalogPreferences(query: CatalogQuery, locale: Locale) {
  const he = locale === "he";
  const count = query.guests ? (he ? `מספר הילדים: ${query.guests}` : `Количество детей: ${query.guests}`) : "";
  const place = query.place === "indoor" ? (he ? "בפנים" : "в помещении")
    : query.place === "outdoor" ? (he ? "בחוץ" : "на улице") : "";
  const language = query.spoken === "ru" ? (he ? "רוסית" : "русский")
    : query.spoken === "he" ? (he ? "עברית" : "иврит") : "";
  return [
    count,
    place && (he ? `מקום: ${place}` : `Место: ${place}`),
    language && (he ? `שפת ההפעלה: ${language}` : `Язык программы: ${language}`),
  ].filter(Boolean);
}
