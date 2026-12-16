import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, statSync } from "node:fs";
import { HEROES, getHeroImage } from "../data/heroes.ts";
import { ADDONS } from "../data/addons.ts";
import { PROGRAMS } from "../data/programs.ts";
import { HERO_COPY, PROGRAM_COPY } from "../lib/program-copy.ts";
import { registerHooks } from "node:module";
import { filterPrograms, getProgramCover } from "../lib/filtering.ts";
import { coverHeroes, withCoverHeroFirst } from "../lib/cover-heroes.ts";
import { hasStartingPrice, formatProgramPriceLabel } from "../lib/prices.ts";
import { catalogMatches, catalogPreferences, findSlotHeroes, searchKey, emptyCatalog, readCatalogQuery, writeCatalogQuery } from "../lib/catalog-search.ts";

// Node's native TypeScript loader needs the suffix on the app's three relative imports.
const routing = registerHooks({
  resolve(specifier, context, next) {
    return next(context.parentURL?.endsWith("/lib/hero-slots.ts") && specifier.startsWith("./")
      ? specifier + ".ts" : specifier, context);
  },
});
const { heroesForSlot, slotPreviewSize, heroProgramRank, programsForHero } = await import("../lib/hero-slots.ts");
routing.deregister();

const availablePrograms = (segment, audience, query = emptyCatalog) => filterPrograms(
  PROGRAMS, segment, { kidsCount: null, location: query.place || null, language: query.spoken || null }, audience,
).filter(p => catalogMatches(p, query));

test("Макси keeps its old links, supports bilingual and legacy searches, and respects the budget", () => {
  const maxi = PROGRAMS.find(p => p.id === "super-heroes");
  const hebrew = PROGRAM_COPY.he[maxi.id].title;
  assert.equal(maxi.title, "Макси");
  assert.equal(hebrew, "מקסי");
  for (const q of ["Макси", "מקסי", "Maxi", "All Heroes", "all-heroes"]) {
    assert.ok(catalogMatches(maxi, { ...emptyCatalog, q }, hebrew), q);
    assert.equal(catalogMatches(maxi, { ...emptyCatalog, q, budget: String(maxi.priceFrom - 1) }, hebrew), false);
  }
  const results = availablePrograms("all", undefined, { ...emptyCatalog, q: "All Heroes" });
  assert.deepEqual(results.map(p => p.id), ["super-heroes"]);
});

test("the presenter in a Sonic costume and the Sonic mascot use distinct photos, types and localized labels", () => {
  const costume = HEROES.find(h => h.id === "sonic-costume");
  const mascot = HEROES.find(h => h.id === "sonic-mascot");
  assert.equal(costume.kind, "costume");
  assert.equal(mascot.kind, "mascot");
  assert.notEqual(costume.name, mascot.name);
  assert.notEqual(HERO_COPY.he[costume.id], HERO_COPY.he[mascot.id]);
  assert.notEqual(getHeroImage(costume.id), getHeroImage(mascot.id));
  assert.ok(existsSync(new URL("../public" + getHeroImage(costume.id), import.meta.url)));
  const sonic = PROGRAMS.find(p => p.id === "sonic-party");
  assert.equal(sonic.heroSlots[0].priorityHeroIds[0], costume.id);
  assert.equal(sonic.heroSlots[1].priorityHeroIds[0], mascot.id);
});

const routes = [{ segment: "all" }];
for (const gender of ["girl", "boy"]) {
  for (let age = 1; age <= 10; age++) routes.push({ segment: gender, audience: { gender, age } });
}

test("all 54 main covers lead with the pictured characters without changing eligibility", () => {
  const checked = new Set();
  for (const { segment, audience } of routes) {
    for (const p of availablePrograms(segment, audience).filter(p => p.ageCoverSet)) {
      const cover = getProgramCover(p, segment, audience);
      checked.add(cover);
      for (const slot of p.heroSlots) {
        const pictured = coverHeroes[cover][slot.kind];
        const eligible = heroesForSlot(slot, HEROES, segment, audience, "");
        assert.ok(eligible.some(h => h.id === pictured), cover);
        const expected = eligible.map(h => h.id);
        const choices = withCoverHeroFirst(eligible, cover, slot.kind).map(h => h.id);
        assert.deepEqual(choices, [pictured, ...expected.filter(id => id !== pictured)]);
        assert.deepEqual(eligible.map(h => h.id), expected);
        const restricted = eligible.filter(h => h.id !== pictured);
        assert.equal(withCoverHeroFirst(restricted, cover, slot.kind), restricted);
      }
    }
  }
  assert.equal(checked.size, 54);
  assert.deepEqual(checked, new Set(Object.keys(coverHeroes)));
  assert.equal(coverHeroes["/programs/covers/ages/boy-3/start.webp"].costume, "sky");
  assert.equal(coverHeroes["/programs/covers/ages/girl-3/standard.webp"].costume, "sky");
});

test("Sonic reaches every visible costume slot for ages 1–10 and /all except K-pop", () => {
  const programs = new Set();
  for (const { segment, audience } of routes) {
    for (const language of ["", "he", "ru"]) {
      for (const program of availablePrograms(segment, audience)) {
        for (const slot of program.heroSlots) {
          const options = heroesForSlot(slot, HEROES, segment, audience, language);
          const ids = withCoverHeroFirst(options, getProgramCover(program, segment, audience), slot.kind).map(h => h.id);
          const note = [program.id, language, segment, audience?.age, slot.kind].join(" ");
          if (slot.kind === "costume" && program.id !== "kpop") {
            programs.add(program.id);
            assert.equal(ids.filter(id => id === "sonic-costume").length, 1, note);
            assert.ok(!ids.includes("sonic-mascot"), note);
            assert.ok(ids.indexOf("sonic-costume") < slotPreviewSize(slot), "Sonic visible before expanding " + note);
            if (program.id === "sonic-party") assert.equal(ids[0], "sonic-costume", note);
          } else assert.ok(!ids.includes("sonic-costume"), note);
          if (program.id === "kpop") assert.deepEqual(ids, ["kpop-rumi","kpop-zoey","kpop-mira"], note);
        }
      }
    }
  }
  assert.equal(programs.size, 25);
  for (const id of ["start","standart","super-heroes","marvel-superheroes","sonic-party"]) assert.ok(programs.has(id));
});

test("a program's included hero cannot override the curated girls' list", () => {
  const costume = { kind: "costume", includedHeroIds: ["deadpool"] };
  const all = heroesForSlot(costume, HEROES, "all", undefined, "");
  assert.ok(all.some(hero => hero.id === "deadpool"));
  for (const age of [1, 5, 10]) {
    const girls = heroesForSlot(costume, HEROES, "girl", { gender: "girl", age }, "");
    assert.ok(girls.some(hero => hero.id === "sonic-costume"));
    assert.ok(!girls.some(hero => hero.id === "deadpool"));
  }
});

test("a costume outside the shortlist stays selected and can be found by its localized name", () => {
  const heroes = HEROES.filter(h => h.kind === "costume" && h.segments.includes("all"));
  const translations = new Map(Object.entries(HERO_COPY.he));
  const snapshot = [...heroes];
  const sonic = heroes.find(h => h.id === "sonic-costume");
  const selected = heroes.at(-1);
  const subset = findSlotHeroes(heroes, selected, "", translations, 6);
  assert.equal(subset.length, 6);
  assert.equal(subset.at(-1), selected);
  for (const name of ["Соник", "Sonic", "סוניק"]) {
    assert.deepEqual(findSlotHeroes(heroes, undefined, searchKey(name), translations, 6), [sonic]);
  }
  assert.deepEqual(findSlotHeroes(heroes, selected, "xyz", translations, 6), []);
  assert.deepEqual(heroes, snapshot);
});

test("active characters and extras have local lightweight images and translations", () => {
  const image = name => new URL("../public/album/characters/" + name + ".webp", import.meta.url);
  for (const h of HEROES.filter(h => h.segments.length && h.languages.length)) {
    assert.ok(HERO_COPY.he[h.id], h.id);
    assert.ok(statSync(image(h.id + "-216")).size < 65000, h.id);
    assert.ok(existsSync(image(h.id + "-660")), h.id);
  }
  for (const name of ["sonic-cutout", "sky-cutout"]) assert.ok(existsSync(image(name + "-660")));
  for (const addon of ADDONS) if (addon.icon) assert.ok(existsSync(image("extra-" + addon.id)));
});

test("event constraints respect age, the actual number of guests, venue, language and base price", () => {
  const query = { ...emptyCatalog, guests: "25", place: "outdoor", spoken: "he", budget: "2200" };
  const results = availablePrograms("girl", { gender: "girl", age: 5 }, query);
  assert.ok(results.some(p => p.id === "super-heroes"));
  for (const p of results) {
    assert.ok(p.locations.includes("outdoor") && p.languages.includes("he") && !p.ruOnly, p.id);
    assert.ok(p.priceFrom <= 2200 && (p.maxKids === null || p.maxKids >= 25));
  }
  const start = PROGRAMS.find(p => p.id === "start");
  assert.ok(catalogMatches(start, { ...emptyCatalog, guests: "15", budget:"1300" }));
  assert.ok(!catalogMatches(start, { ...emptyCatalog, guests: "16" }));
  assert.equal(availablePrograms("all", undefined, { ...query, budget: "1" }).length, 0);
});

test("a shared selection round-trips without overwriting program or campaign; drafts exclude free text and budget", () => {
  const params = new URLSearchParams("utm_source=test&program=super-heroes");
  const query = { ...emptyCatalog, q:"супер", guests:"25", place:"outdoor", spoken:"he", budget:"2200", order:"price" };
  writeCatalogQuery(params, query);
  assert.deepEqual(readCatalogQuery(params), query);
  assert.deepEqual(catalogPreferences(query, "ru"), ["Количество детей: 25","Место: на улице","Язык программы: иврит"]);
  assert.deepEqual(catalogPreferences(query, "he"), ["מספר הילדים: 25","מקום: בחוץ","שפת ההפעלה: עברית"]);
  writeCatalogQuery(params, emptyCatalog);
  assert.equal(params.toString(), "utm_source=test&program=super-heroes");
  assert.deepEqual(readCatalogQuery(new URLSearchParams("budget=NaN&place=nowhere&spoken=other&guests=-2&order=unknown")), emptyCatalog);
});

test("search tolerates spaces, hyphens, case, Hebrew and a second title in the other language", () => {
  const p = PROGRAMS.find(p => p.id === "kpop");
  for (const q of ["K-POP","k pop","kpop","מסיבת"]) assert.ok(catalogMatches(p,{...emptyCatalog,q},"מסיבת קיי פופ"));
  assert.ok(!catalogMatches(p, { ...emptyCatalog,q:"несуществующая" }));
});

test("circus and optional extras retain a starting price in both locales", () => {
  assert.equal(hasStartingPrice("circus"), true);
  assert.equal(formatProgramPriceLabel("super-heroes",2000), "2 000 ₪");
  assert.equal(formatProgramPriceLabel("super-heroes",2200,"ru",1), "от 2 200 ₪");
  assert.equal(formatProgramPriceLabel("super-heroes",2200,"he",1), "החל מ־2,200 ₪");
});

test("a character opens the matching theme before optional roles, without reordering the full catalogue", () => {
  const all = availablePrograms("all");
  const original = all.map(p => p.id);
  for (const [hero, target] of [
    ["sonic-costume", "sonic-party"], ["sonic-mascot", "sonic-party"], ["elsa", "princesses"],
    ["spiderman", "marvel-superheroes"], ["pikachu-mascot", "pikachu-party"],
    ["kpop-rumi", "kpop"], ["barbie", "barbie"], ["wednesday", "wednesday"], ["squid-soldier", "squid-game"],
  ]) {
    const result = programsForHero(all, hero, HEROES, "all", undefined, "");
    assert.equal(result[0].id, target, hero);
    assert.ok(!result.slice(0, 3).some(p => p.id === "mishanya"), hero);
  }
  assert.deepEqual(programsForHero(all, "unknown", HEROES, "all", undefined, ""), []);
  assert.deepEqual(all.map(p => p.id), original);
  for (const h of HEROES.filter(h => h.segments.includes("all") && h.languages.length && getHeroImage(h.id))) {
    const result = programsForHero(all, h.id, HEROES, "all", undefined, "");
    assert.ok(result.length > 0 && result[0].id !== "mishanya", h.id);
  }
});

test("a recommended guest is distinct from the theme on programme cards", () => {
  const rank = (id, hero) => heroProgramRank(PROGRAMS.find(p => p.id === id), hero);
  assert.equal(rank("princesses", "elsa"), 0);
  assert.equal(rank("princesses", "pikachu-mascot"), 2);
  assert.equal(rank("pikachu-party", "pikachu-mascot"), 0);
  assert.equal(rank("pirates", "ninjago"), 2);
  assert.equal(rank("leon-dj-marshmello", "among-us-mascot"), 2);
  assert.equal(rank("leon-dj-marshmello", "dj-marshmello"), 0);
});
test("category filters respect the current age, and keep campaign information in links", () => {
  const params = new URLSearchParams("utm_source=test&category=shows");
  const query = readCatalogQuery(params);
  const shows = availablePrograms("all", undefined, query);
  assert.ok(shows.some(p => p.id === "tesla") && !shows.some(p => p.id === "start"));
  const early = availablePrograms("boy", { gender:"boy", age:1 }, query);
  assert.ok(early.some(p => p.id === "circus") && !early.some(p => p.id === "tesla"));
  writeCatalogQuery(params, { ...emptyCatalog, category: "heroes" });
  assert.equal(readCatalogQuery(params).category, "heroes");
  assert.equal(params.get("utm_source"), "test");
  assert.equal(readCatalogQuery(new URLSearchParams("category=unknown")).category, "");
});
