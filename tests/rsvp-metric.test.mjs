import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../functions/api/rsvp-metric.js";
import { recordServiceAction } from "../components/rsvp/service-metric.ts";

const migration = readFileSync(new URL("../migrations/0019_rsvp_service_counts.sql", import.meta.url), "utf8");
const origin = "https://site.example";

function setup(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(migration);
  db.exec(migration);
  const env = { GIFT_DB: {
    prepare(sql) {
      const query = db.prepare(sql);
      return { all: () => query.all(), bind: (...args) => ({ run: () => query.run(...args) }) };
    },
  } };
  const request = (action, options = {}) => {
    const headers = { Origin: options.origin ?? origin, "X-RSVP-Action": action };
    const request = new Request(origin + "/api/rsvp-metric" + (options.query ?? ""), {
      headers, method: options.method ?? "POST", body: options.body,
    });
    return onRequest({ request, env });
  };
  return { db, request };
}

test("RSVP metrics are anonymous daily counts, not new customer records", async (t) => {
  const { db, request } = setup(t);
  assert.equal((await request("", { method:"HEAD" })).status, 204);
  assert.equal(db.prepare("SELECT count(*) AS count FROM rsvp_service_counts").get().count, 0);
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(new Date());
  for (const action of ["invitation_save", "organizer_contact", "invitation_share", "invitation_share"]) {
    const response = await request(action);
    assert.equal(response.status, 204);
    assert.equal(response.body, null);
  }
  const totals = db.prepare("SELECT * FROM rsvp_service_counts ORDER BY action").all();
  assert.deepEqual(totals.map(row => Object.values(row)), [
    [day, "invitation_save", 1], [day, "invitation_share", 2], [day, "organizer_contact", 1],
  ]);
});

test("catalog impressions and opens are separate by language, and never a Lead", async (t) => {
  const { db, request } = setup(t);
  for (const locale of ["ru", "he"]) {
    for (const type of ["shown", "open"]) {
      assert.equal((await request("catalog_" + type + "_" + locale)).status, 204);
    }
  }
  assert.equal(db.prepare("SELECT count(*) AS count FROM rsvp_service_counts").get().count, 4);
});

test("no public read, cross-origin write, user data or commercial event accepted", async (t) => {
  const { db, request } = setup(t);
  for (const [action, options, status] of [
    ["invitation_share", { method: "GET" }, 405],
    ["invitation_share", { origin: "https://elsewhere.example" }, 403],
    ["invitation_share", { body: "private content" }, 400],
    ["invitation_share", { query: "?event=private" }, 400],
    ["organizer_contact:private", {}, 400],
    ["Lead", {}, 400],
    ["whatsapp_click", {}, 400],
  ]) assert.equal((await request(action, options)).status, status);
  assert.equal(db.prepare("SELECT count(*) AS count FROM rsvp_service_counts").get().count, 0);
});

test("a blocked counter cannot stop WhatsApp and sends only the fixed action", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  recordServiceAction("organizer_contact");
  assert.deepEqual(fetch.mock.calls[0].arguments, ["/api/rsvp-metric", {
    method: "POST", headers: { "X-RSVP-Action": "organizer_contact" },
    credentials: "omit", referrerPolicy: "origin", keepalive: true,
  }]);
});
