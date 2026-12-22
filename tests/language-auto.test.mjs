import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../lib/language-auto.ts", import.meta.url), "utf8");
const literal = source.slice(source.indexOf("`(function") , source.lastIndexOf("`") + 1);
const script = vm.runInNewContext(literal);

function visit(path, languages) {
  const url = new URL(path, "https://mishanya-show.com");
  const result = { to: null, cleaned: null };
  vm.runInNewContext(script, {
    URLSearchParams, String,
    navigator: { languages, language: languages[0] },
    location: { pathname: url.pathname, search: url.search, hash: url.hash, replace: (to) => { result.to = to; } },
    history: { state: null, replaceState: (_s, _t, to) => { result.cleaned = to; } },
  });
  return result;
}

test("Hebrew phone goes to Hebrew and keeps the campaign tags", () => {
  assert.equal(visit("/?utm_source=google&utm_campaign=gbp", ["he-IL", "en-US"]).to, "/he?utm_source=google&utm_campaign=gbp");
  assert.equal(visit("/", ["iw"]).to, "/he");
  assert.equal(visit("/ru/programs/tesla?lang=auto#faq", ["he"]).to, "/he/programs/tesla#faq");
});
test("Russian, English and mixed phones stay on Russian", () => {
  for (const langs of [["ru-IL"], ["en-US"], ["he-IL", "ru"], ["uk-UA", "he"]]) assert.equal(visit("/", langs).to, null);
  assert.deepEqual(visit("/ru/all?lang=auto&utm_source=g", ["ru"]), { to: null, cleaned: "/ru/all?utm_source=g" });
});
test("direct Russian addresses and the manual switch are respected", () => {
  assert.equal(visit("/ru", ["he"]).to, null);
  assert.equal(visit("/ru/all", ["he"]).to, null);
  assert.equal(visit("/he?lang=auto", ["he"]).to, null);
});
