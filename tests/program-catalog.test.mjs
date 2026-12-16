import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { PROGRAMS } from "../data/programs.ts";
import { filterPrograms, getAgePhotoCover, getProgramCover } from "../lib/filtering.ts";

const programsSource = readFileSync(new URL("../data/programs.ts", import.meta.url), "utf8");
const programCopySource = readFileSync(new URL("../lib/program-copy.ts", import.meta.url), "utf8");

function programBlock(id) {
  const idIndex = programsSource.indexOf(`id: "${id}"`);
  assert.notEqual(idIndex, -1, `Program ${id} should exist`);

  const objectStart = programsSource.lastIndexOf("{", idIndex);
  assert.notEqual(objectStart, -1, `Program ${id} should have an object start`);

  let depth = 0;
  for (let index = objectStart; index < programsSource.length; index += 1) {
    const char = programsSource[index];
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return programsSource.slice(objectStart, index + 1);
      }
    }
  }

  throw new Error(`Program ${id} object was not closed`);
}

test("super-heroes remains the universal hero-choice program", () => {
  const block = programBlock("super-heroes");

  assert.match(block, /title:\s*"Макси"/);
  assert.match(block, /tagline:\s*"Ведущий в костюме и ростовая кукла на выбор"/);
  assert.match(block, /segments:\s*\["boy", "girl", "all"\]/);
  assert.match(block, /\.\.\.MAIN_PROGRAM_HERO_SLOT_SETTINGS/);
  assert.match(block, /\{\s*label:\s*"Ростовая кукла на выбор",\s*kind:\s*"mascot"\s*\}/);
});

test("the two-character package has a localized Hebrew name", () => {
  assert.match(programCopySource, /"super-heroes":\s*\{\s*title:\s*"מקסי"/);
});

test("Marvel superheroes is a separate program with the new boy cover", () => {
  const block = programBlock("marvel-superheroes");

  assert.match(block, /title:\s*"Marvel-вечеринка"/);
  assert.match(block, /cover:\s*"\/programs\/super-heroes-boys\.webp"/);
  assert.match(block, /priorityHeroIds:\s*\["spiderman", "captain-america", "bumblebee", "optimus-prime", "superman", "deadpool"\]/);
});

test("core programs stay first in the requested catalog order", () => {
  const orderedIds = [...programsSource.matchAll(/^\s*id:\s*"([^"]+)"/gm)].map((match) => match[1]);

  assert.deepEqual(orderedIds.slice(0, 6), [
    "start",
    "standart",
    "super-heroes",
    "mishanya",
    "chemistry",
    "foam",
  ]);
});

test("thematic programs prioritize heroes without restricting the full choice", () => {
  const thematicProgramIds = [
    "marvel-superheroes",
    "unicorn-toddler-girls",
    "paw-patrol-toddler-girls",
    "paw-patrol-toddler-boys",
    "masha-bear",
    "mickey-mouse-party",
    "princesses",
    "fixiki-girls",
    "ladybug-party",
    "trolls-party",
    "pirates",
    "pikachu-party",
    "labubu-party",
    "sonic-party",
    "pj-masks",
    "minecraft",
    "huggy-wuggy-party",
    "leon-dj-marshmello",
    "frozen-toddler-girls",
    "stitch-ohana-party",
  ];

  for (const id of thematicProgramIds) {
    const block = programBlock(id);

    assert.doesNotMatch(block, /onlyHeroIds/);
    assert.match(block, /priorityHeroIds/);
    assert.doesNotMatch(block, /label:\s*"Образ ведущ(?:его|ей)"/);
    assert.doesNotMatch(block, /label:\s*"Ростовая кукла"/);
    assert.doesNotMatch(block, /label:\s*"Персонаж на выбор"/);
  }
});

test("K-pop limits the presenter choice to the three themed costumes", () => {
  const block = programBlock("kpop");
  const kpopHeroIds = /\["kpop-rumi", "kpop-zoey", "kpop-mira"\]/;

  assert.match(block, new RegExp(`onlyHeroIds:\\s*${kpopHeroIds.source}`));
  assert.match(block, new RegExp(`priorityHeroIds:\\s*${kpopHeroIds.source}`));
});

test("age pages use a different photograph for each visible program and audience", () => {
  const primaryFiles = new Map();
  const filters = { kidsCount: null, language: null, location: null };
  const corePrograms = PROGRAMS.filter((program) => program.ageCoverSet);
  const checkAssets = (cover, isQuest) => {
    const suffixes = isQuest ? ["", "-352"] : ["", "-352", "-wide", "-wide-384"];
    for (const suffix of suffixes) {
      const file = new URL(`../public${cover.replace(/\.webp$/, suffix + ".webp")}`, import.meta.url);
      assert.ok(existsSync(file), file.pathname);
      if (!suffix) {
        const digest = createHash("sha256").update(readFileSync(file)).digest("hex");
        assert.ok(!primaryFiles.has(digest), `${cover} repeats ${primaryFiles.get(digest)}`);
        primaryFiles.set(digest, cover);
      }
    }
  };

  for (const gender of ["boy", "girl"]) {
    for (let age = 1; age <= 10; age++) {
      const audience = { gender, age };
      const visible = filterPrograms(corePrograms, gender, filters, audience);
      const directory = `/programs/covers/ages/${gender}-${age}/`;
      for (const program of visible) {
        const cover = getProgramCover(program, gender, audience);
        assert.equal(cover, directory + program.ageCoverSet + ".webp");
        checkAssets(cover, false);
      }
      const quest = getAgePhotoCover("quests", audience);
      if (age >= 5) {
        assert.equal(quest, directory + "quests.webp");
        checkAssets(quest, true);
      } else {
        assert.equal(quest, undefined);
      }
    }
  }
  assert.equal(primaryFiles.size, 63);
});

test("the shared catalog and audiences without an age retain their program covers", () => {
  for (const program of PROGRAMS.filter((item) => item.ageCoverSet)) {
    assert.equal(getProgramCover(program, "all"), program.cover);
    assert.equal(getProgramCover(program, "all", { gender: "boy", age: 11 }), program.cover);
    assert.equal(getProgramCover(program, "girl", { gender: "girl" }), program.cover);
    assert.equal(getProgramCover(program, "girl", { gender: "girl", age: 3.5 }), program.cover);
    for (const suffix of ["", "-352", "-wide", "-wide-384"]) {
      const filename = program.cover.replace(/\.webp$/, suffix + ".webp");
      assert.ok(existsSync(new URL("../public" + filename, import.meta.url)), filename);
    }
  }
  assert.equal(getAgePhotoCover("quests"), undefined);
  for (const name of ["quests.webp", "quests-352.webp"]) {
    assert.ok(existsSync(new URL("../public/programs/covers/" + name, import.meta.url)), name);
  }
});
