import { getHeroImage } from "@/data/heroes";
import { filterPrograms, getProgramCover } from "@/lib/filtering";
import { programsForHero, heroProgramRank } from "@/lib/hero-slots";
import { formatProgramPriceLabel } from "@/lib/prices";
import { getLocalizedHeroes, getLocalizedPrograms } from "@/lib/localized-data";
import { searchKey } from "@/lib/catalog-search";
import type { Locale } from "@/lib/i18n";
import { CharacterPicker } from "@/components/album/CharacterPicker";

// Keep the curated order and append newly available costumes automatically.
const priority = [
  "elsa", "sonic-costume", "spiderman", "unicorn-mascot", "kpop-rumi", "pikachu-mascot",
  "bumblebee", "labubu", "racer", "sky", "bunny", "leon-brawl",
  "sonic-mascot", "stitch", "stitch-mascot", "captain-america", "kpop-mira", "marshall-mascot",
  "kpop-zoey", "huggy-wuggy-mascot", "olaf", "kissy-missy", "anna", "masha-bear-inflatable",
  "optimus-prime", "lol-bee-mascot", "ladybug", "lol-unicorn-mascot", "cat-noir", "mickey-mouse-mascot",
  "rapunzel", "minnie-mouse-mascot", "lol-unicorn", "among-us-mascot", "lol-bee", "lol-surprise-boy",
  "dj-marshmello", "mashenka", "batman-mascot", "superman", "hulk-mascot", "wednesday",
  "minion", "tinker-bell", "nu-pogodi-wolf-hare", "unicorn", "ninjago", "barbie",
  "barbie-ken", "tom-and-jerry", "ninja-turtle", "pj-owlette", "pj-gekko", "pj-catboy",
  "squid-soldier", "minnie-mouse", "mickey-mouse", "deadpool", "harry-potter", "hermione",
  "tiktoker-boy", "tiktoker-girl", "fixiki-boy", "fixiki-girl", "minecraft-girl", "minecraft-boy",
  "mermaid", "pirate", "troll-branch", "troll-poppy", "harley-quinn", "popit-girl",
  "popit-boy",
];

export function HeroesStrip({ locale = "ru" }: { locale?: Locale }) {
  const other = new Map(getLocalizedHeroes(locale === "ru" ? "he" : "ru").map(h => [h.id, h.name]));
  const rank = (id: string) => priority.includes(id) ? priority.indexOf(id) : priority.length;
  const available = getLocalizedHeroes(locale);
  const programs = filterPrograms(getLocalizedPrograms(locale), "all", { kidsCount: null, language: null, location: null });
  const heroes = available
    .filter(h => h.segments.includes("all") && h.languages.length && getHeroImage(h.id))
    .sort((a,b) => rank(a.id) - rank(b.id))
    .map(h => {
      const matches = programsForHero(programs, h.id, available, "all", undefined, "");
      return {
        id: h.id,
        count: matches.length,
        options: matches.slice(0, 3).map(p => ({ id: p.id, featured: heroProgramRank(p, h.id) === 0 })),
        name: h.name,
        kind: h.kind,
        ruOnly: !h.languages.includes("he"),
        search: [h.id, h.name, other.get(h.id) ?? ""].map(searchKey).join(" "),
      };
    });
  const summaries = Object.fromEntries(programs.map(p => [p.id, {
    title: p.title, price: formatProgramPriceLabel(p.id, p.priceFrom, locale),
    duration: p.durationLabel, cover: getProgramCover(p, "all"),
  }]));
  return <CharacterPicker heroes={heroes} programs={summaries} locale={locale} />;
}
