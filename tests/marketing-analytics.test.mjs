import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { marketingBootstrap } from "../shared/marketing-analytics.ts";

const pixelsSource = readFileSync(new URL("../components/MarketingPixels.tsx", import.meta.url), "utf8");
const eventsSource = readFileSync(new URL("../components/MarketingEvents.tsx", import.meta.url), "utf8");
const rootDocumentSource = readFileSync(new URL("../app/RootDocument.tsx", import.meta.url), "utf8");

test("Google Tag Manager is installed with its script and noscript snippets", () => {
  assert.match(rootDocumentSource, /GTM-NBGL3X4H/);
  assert.match(rootDocumentSource, /googletagmanager\.com\/gtm\.js/);
  assert.match(rootDocumentSource, /googletagmanager\.com\/ns\.html/);
  assert.match(marketingBootstrap("123"), /window\.dataLayer/);
  assert.ok(rootDocumentSource.indexOf("__html: GOOGLE_TAG_MANAGER_EVENT_BRIDGE_SCRIPT") <
    rootDocumentSource.indexOf("__html: GOOGLE_TAG_MANAGER_BOOT_SCRIPT"));
});

test("the previous direct GA4 loader is removed", () => {
  assert.doesNotMatch(pixelsSource, /NEXT_PUBLIC_GA_MEASUREMENT_ID/);
  assert.doesNotMatch(pixelsSource, /googletagmanager\.com\/gtag\/js/);
});

test("Meta pixel sends the initial PageView from the pixel bootstrap", () => {
  const initIndex = pixelsSource.indexOf("fbq('init'");
  const pageViewIndex = pixelsSource.indexOf("fbq('track', 'PageView')");

  assert.notEqual(initIndex, -1);
  assert.notEqual(pageViewIndex, -1);
  assert.ok(pageViewIndex > initIndex);
});

test("route tracking skips the first Meta PageView to avoid duplicate initial events", () => {
  assert.match(eventsSource, /skipInitialMetaPageViewRef/);
  assert.match(eventsSource, /skipInitialMetaPageViewRef\.current = false/);
});

function simulate(href = "https://site.example/ru", referrer = "") {
  const handlers = {};
  const meta = [];
  const window = {
    addEventListener(type, handler, capture) {
      assert.equal(capture, true);
      handlers[type] = handler;
    },
    fbq: (...args) => meta.push(args),
  };
  class Element {
    constructor(url) { this.href = url; }
    closest() { return this; }
  }
  runInNewContext(marketingBootstrap("12345"), {
    window, location: new URL(href), document: { referrer }, URL, Element,
  });
  function click(dest, extra = {}) {
    let stopped = false;
    const event = {
      button: 0, type: "click", isTrusted: true, target: new Element(dest),
      stopPropagation() { stopped = true; },
      ...extra,
    };
    handlers[event.type]?.(event);
    return stopped;
  }
  return { click, window, meta };
}

test("the public business link queues exactly one safe GTM event and a custom Meta click", () => {
  for (const destination of [
    "https://wa.me/12345?text=private",
    "https://api.whatsapp.com/send?phone=12345&text=private",
    "https://web.whatsapp.com/send/?phone=12345",
    "whatsapp://send?phone=12345&text=private",
  ]) {
    const s = simulate("https://site.example/he/contacts?utm_source=ads&gclid=abc-123");
    assert.equal(s.click(destination), true);
    assert.equal(JSON.stringify(s.window.dataLayer), '[{"event":"whatsapp_click"}]');
    assert.deepEqual(s.meta, [["trackCustom", "WhatsAppClick"]]);
  }
});

test("service, unknown, synthetic and cancelled clicks never count as commercial", () => {
  const s = simulate();
  for (const dest of [
    "https://wa.me/?text=private", "https://wa.me/2222", "https://wa.me/123456",
    "https://wa.me/12345/more", "https://wa.me.example.com/12345",
    "https://api.whatsapp.com/send?phone=12345&phone=2222",
    "https://chat.whatsapp.com/example", "https://site.example/wa.me/12345",
    "https://wa.me@elsewhere.com/12345", "http://wa.me/12345", "mailto:test@example.com",
    "tel:+12345", "invalid wa.me",
  ]) s.click(dest);
  for (const extra of [{ isTrusted:false }, { defaultPrevented:true }, { type:"auxclick", button:1 }]) {
    s.click("https://wa.me/12345", extra);
  }
  assert.equal(s.click("https://site.example/ru/all"), false);
  assert.equal(s.window.dataLayer.length, 0);
  assert.deepEqual(s.meta, []);
  const gift = simulate("https://site.example/gift?src=party-qr");
  gift.click("https://wa.me/12345");
  assert.equal(gift.window.dataLayer.length, 0);
});

test("local album previews do not record marketing events", () => {
  for (const hostname of ["localhost", "127.0.0.1", "[::1]"]) {
    const { window } = simulate(`http://${hostname}:3003/ru/all?program=start`);
    assert.equal(window.mishanyaMarketing, undefined);
    assert.equal(window.dataLayer, undefined);
  }
});

test("private URLs never initialize marketing, even on a public route", () => {
  for (const suffix of [
    "?text=private", "?phone=12345", "?event=private", "#token=private",
    "?utm_source=https%3A%2F%2Fwa.me%2F12345", "?utm_term=private%40address.com",
    "?utm_source=ok&private=unknown", "?manage=1",
  ]) assert.equal(simulate("https://site.example/ru" + suffix).window.mishanyaMarketing, undefined);
  for (const ref of ["https://site.example/invite?event=x", "https://site.example/my-event", "https://wa.me/12345"]) {
    assert.equal(simulate("https://site.example/ru", ref).window.mishanyaMarketing, undefined);
  }
  assert.equal(simulate("https://site.example/ru/programs?program=abc#main").window.mishanyaMarketing, true);
});

test("invitation, administration and unknown documents do not mount advertising tags", () => {
  for (const route of ["(rsvp)/layout.tsx", "(admin)/layout.tsx", "not-found.tsx"]) {
    const layout = readFileSync(new URL("../app/" + route, import.meta.url), "utf8");
    assert.match(layout, /marketing=\{false\}/);
  }
  assert.ok(rootDocumentSource.includes('name="referrer" content={marketing ? "strict-origin" : "no-referrer"}'));
  assert.match(rootDocumentSource, /marketing && <noscript>/);
  assert.match(rootDocumentSource, /marketing && <>[\s\S]*<MarketingPixels \/>/);
  assert.doesNotMatch(eventsSource, /Lead|event_label|destination|searchParams/);
});

test("a blocked provider cannot interfere with the visitor's native WhatsApp link", () => {
  const s = simulate();
  s.window.dataLayer.push = () => { throw Error("blocked Google"); };
  assert.doesNotThrow(() => s.click("https://wa.me/12345"));
  assert.equal(s.meta.length, 1);
  s.window.fbq = () => { throw Error("blocked Meta"); };
  assert.doesNotThrow(() => s.click("https://wa.me/12345"));
});
