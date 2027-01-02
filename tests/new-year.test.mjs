import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { NEW_YEAR_PHOTO_SIZE, NEW_YEAR_PROGRAMS, newYearMessage, newYearPath, newYearProgram } from "../data/new-year.ts";
import { newOrderKey } from "../components/ded-moroz/orderKey.ts";
import { orderRequestKeyPattern } from "../shared/ded-moroz.ts";

test("the video form creates a valid unique order key even without randomUUID", () => {
  const webview = { getRandomValues: crypto.getRandomValues.bind(crypto) };
  const keys = [newOrderKey(), newOrderKey(webview), newOrderKey(webview)];
  for (const key of keys) assert.match(key, orderRequestKeyPattern);
  assert.equal(new Set(keys).size, keys.length);
});

test("the catalog lists the fixed video price and all approved in-person offers", () => {
  assert.deepEqual(NEW_YEAR_PROGRAMS.map(p => [p.id, p.options.map(o => [o.minutes ?? null, o.price])]), [
    ["video-greeting", [[null, 250]]],
    ["ded-moroz", [[20, 800], [30, 1000]]],
    ["ded-moroz-snegurochka", [[30, 1200], [60, 1500]]],
    ["olaf", [[60, 1700], [90, 2300]]],
    ["grinch", [[60, 2000], [90, 2500]]],
    ["circus", [[45, 1800]]],
    ["new-year-night", [[null, 3500]]],
  ]);
  assert.equal(newYearProgram("circus").options[0].from, true);
});

test("performer photographs follow the supplied cast assignments", () => {
  const greeting = newYearProgram("video-greeting");
  assert.equal(greeting.photo, "video-greeting-book");
  assert.equal(greeting.cardPhoto ?? greeting.photo, greeting.photo);
  assert.equal(newYearProgram("ded-moroz").photo, "solo-red-winter-v1");
  assert.equal(newYearProgram("ded-moroz-snegurochka").photo, "ded-moroz-snegurochka");
  assert.equal(newYearProgram("olaf").photo, "ded-moroz-snegurochka-olaf");
  assert.deepEqual(newYearProgram("olaf").gallery.map((item) => item.photo), ["ded-moroz-snegurochka", "olaf"]);
  // 2026-10-07: Mikhail chose one group photo with the Grinch as the main image.
  assert.equal(newYearProgram("grinch").photo, "grinch-trio");
  assert.deepEqual(newYearProgram("grinch").gallery.map((item) => item.photo), ["mishanya-blue-pair", "grinch"]);
  assert.equal(newYearProgram("ded-moroz").video, "DaHgXCqYOjY");
});

test("every duration creates a localized WhatsApp message with the selected price", () => {
  for (const program of NEW_YEAR_PROGRAMS) for (const option of program.options) for (const locale of ["ru", "he"]) {
    const message = newYearMessage(program, option, locale);
    assert.ok(message.toLocaleLowerCase(locale).includes(program.name[locale].toLocaleLowerCase(locale)));
    assert.ok(message.includes(`${option.price} ₪`));
    if (option.minutes) assert.ok(message.includes(`${option.minutes} ${locale === "ru" ? "минут" : "דקות"}`));
    assert.doesNotMatch(message, /Возраст ребёнка:|Город:|Дата:|Время:|undefined/);
    assert.equal(newYearPath(locale, program.id), `/${locale}/holiday/new-year/${program.id}`);
  }
});

test("the video greeting inquiry asks what to send for personalization", () => {
  const greeting = newYearProgram("video-greeting");
  const question = newYearMessage(greeting, greeting.options[0], "ru");
  assert.match(question, /Хочу узнать подробнее/);
  assert.match(question, /Какие фотографии и данные нужно прислать/);
  assert.match(newYearMessage(greeting, greeting.options[0], "he"), /אילו תמונות ופרטים צריך לשלוח/);
});

test("the video greeting preview states the price, duration and spoken language in both locales", () => {
  const { description, options } = newYearProgram("video-greeting");
  for (const text of Object.values(description)) assert.ok(text.includes(`${options[0].price} ₪`));
  assert.match(description.ru, /на русском.*1–4 детей.*6 минут/);
  assert.match(description.he, /ברוסית.*6 דקות.*ארבעה ילדים/);
});

test("video story frames have both WebP sizes with accurate responsive dimensions", async () => {
  for (const scene of ["flight", "book", "wish", "tree", "gift"]) {
    const name = `video-story-${scene}`;
    const [fullWidth, fullHeight] = NEW_YEAR_PHOTO_SIZE[name];
    for (const suffix of [400, 1000]) {
      const file = new URL(`../public/new-year/${name}-${suffix}.webp`, import.meta.url);
      const { format, width, height } = await sharp(fileURLToPath(file)).metadata();
      assert.equal(format, "webp");
      const expectedWidth = suffix === 400 ? 400 : fullWidth;
      assert.deepEqual([width, height], [expectedWidth, Math.round(expectedWidth * fullHeight / fullWidth)]);
    }
  }
});

test("circus preserves the from-price; night does not promise an unknown duration or cast", () => {
  const circus = newYearProgram("circus");
  assert.ok(newYearMessage(circus, circus.options[0], "ru").includes("от 1800 ₪"));
  const night = newYearProgram("new-year-night");
  assert.equal(night.cast, undefined);
  assert.equal(night.options[0].minutes, undefined);
  assert.doesNotMatch(newYearMessage(night, night.options[0], "ru"), /минут/);
  assert.equal(newYearProgram("missing"), undefined);
});

test("2027 event photos are assigned to the matching program and have responsive assets", async () => {
  for (const [id, field, name] of [
    ["ded-moroz", "gallery", "ny2027-solo-santa"],
    ["ded-moroz-snegurochka", "gallery", "ny2027-silver-team"],
    ["grinch", "moments", "ny2027-grinch"],
    ["grinch", "moments", "ny2027-grinch-snow-maiden"],
  ]) {
    const entries = NEW_YEAR_PROGRAMS.flatMap(p => [...(p.gallery ?? []), ...(p.moments ?? [])]);
    assert.equal(entries.filter(item => item.photo === name).length, 1);
    const item = newYearProgram(id)[field].find(item => item.photo === name);
    assert.ok(item?.caption.ru && item?.caption.he);
    const [fullWidth, fullHeight] = NEW_YEAR_PHOTO_SIZE[name];
    for (const suffix of [400, 1000]) {
      const file = new URL(`../public/new-year/${name}-${suffix}.webp`, import.meta.url);
      const { format, width, height, exif } = await sharp(fileURLToPath(file)).metadata();
      const expectedWidth = suffix === 400 ? 400 : fullWidth;
      assert.equal(format, "webp");
      assert.deepEqual([width, height], [expectedWidth, Math.round(expectedWidth * fullHeight / fullWidth)]);
      assert.equal(exif, undefined);
    }
  }
});
