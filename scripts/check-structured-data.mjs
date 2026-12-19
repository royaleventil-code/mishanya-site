// После npm run build запустить node scripts/check-structured-data.mjs. Сеть не нужна.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BRIT_MILA_OPTION_MEDIA } from "../data/brit-mila.ts";
import { EVENT_VIDEOS, getEventVideos, resolveVideoSource } from "../data/event-videos.ts";
import { PROGRAMS } from "../data/programs.ts";
import { SHOWS } from "../data/shows.ts";
import { CARTOONS, cartoonWatchUrl } from "../data/videos.ts";
import { LOCALES } from "../lib/i18n.ts";
import { hasStartingPrice } from "../lib/prices.ts";
import { PROGRAM_COPY } from "../lib/program-copy.ts";

function readPage(path) {
  const html = readFileSync(new URL("../out/" + path + ".html", import.meta.url), "utf8");
  const scripts = html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g);
  const nodes = [...scripts].flatMap((match) => JSON.parse(match[1]));
  assert.ok(nodes.some((node) => node["@type"] === "BreadcrumbList"), path);
  return nodes;
}

function checkPublished(value, id) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/, id);
  assert.ok(Number.isFinite(Date.parse(value)), id);
  const day = value.slice(0, 10);
  assert.equal(new Date(day).toISOString().slice(0, 10), day, id);
}

let programs = 0;
let videos = 0;
for (const locale of LOCALES) {
  for (const program of PROGRAMS) {
    const copy = PROGRAM_COPY[locale][program.id];
    if (locale !== "ru" && !copy) continue;
    const path = locale + "/programs/" + program.id;
    const nodes = readPage(path);
    const service = nodes.find((node) => node["@type"] === "Service");
    assert.equal(service?.name, copy?.title ?? program.title, path);
    assert.equal(new URL(service.url).pathname, "/" + path, path);
    assert.equal(service.provider["@id"], new URL("/#organization", service.url).href, path);
    assert.ok(!nodes.some((node) => [node["@type"]].flat().includes("Product")), path);
    assert.equal(service.aggregateRating, undefined, path);
    assert.equal(service.review, undefined, path);
    const offer = service.offers;
    assert.equal(offer["@type"], "Offer", path);
    for (const field of ["availability", "hasMerchantReturnPolicy", "shippingDetails"]) {
      assert.ok(!(field in offer), path + " " + field);
    }
    if (hasStartingPrice(program.id)) {
      assert.equal(offer.price, undefined, path);
      assert.deepEqual(offer.priceSpecification, { "@type": "PriceSpecification", minPrice: program.priceFrom, priceCurrency: "ILS" }, path);
    } else {
      assert.equal(offer.price, program.priceFrom, path);
      assert.equal(offer.priceCurrency, "ILS", path);
    }
    programs++;
  }

  for (const video of EVENT_VIDEOS) {
    const source = resolveVideoSource(video, locale);
    checkPublished(source.uploadDate, source.videoId);
  }
  const sources = {
    shows: SHOWS,
    "bar-mitzvah": getEventVideos("bar-mitzvah").filter((v) => v.embeddable).map((v) => resolveVideoSource(v, locale)),
    "brit-mila": EVENT_VIDEOS.filter((video) =>
      video.embeddable && Object.values(BRIT_MILA_OPTION_MEDIA).some((media) => media.videoId === video.videoId)
    ),
  };
  for (const [slug, expected] of Object.entries(sources)) {
    const path = locale + "/" + slug;
    const objects = readPage(path).filter((node) => node["@type"] === "VideoObject");
    assert.equal(objects.length, expected.length, path);
    for (const { videoId, uploadDate } of expected) {
      const video = objects.find((node) => node.embedUrl === "https://www.youtube-nocookie.com/embed/" + videoId);
      assert.ok(video?.name && video.thumbnailUrl.includes("/" + videoId + "/"), path + " " + videoId);
      checkPublished(video.uploadDate, videoId);
      assert.equal(video.uploadDate, uploadDate, videoId);
      videos++;
    }
  }

  const catalog = readPage(locale + "/videos");
  assert.doesNotMatch(JSON.stringify(catalog), /"VideoObject"/);
  const list = catalog.find((node) => node["@type"] === "ItemList");
  assert.equal(list.numberOfItems, CARTOONS.length);
  assert.equal(list.itemListElement.length, CARTOONS.length);
  list.itemListElement.forEach(({ position, item }, i) => {
    const cartoon = CARTOONS[i];
    assert.equal(position, i + 1);
    assert.equal(item.url, cartoonWatchUrl(cartoon.videoId));
    assert.equal(item.name, locale === "he" ? cartoon.titleHe : cartoon.title);
    checkPublished(item.datePublished, cartoon.videoId);
    assert.equal(item.datePublished, cartoon.datePublished);
  });
}
console.log("Verified JSON-LD:", programs, "services,", videos, "embedded videos,", LOCALES.length, "cartoon lists");
