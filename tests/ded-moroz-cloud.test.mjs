import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import sharp from "sharp";
import { onRequest } from "../functions/api/ded-moroz/[[path]].js";
import { newChild, newDraft, orderCabinetPath, orderEditDraft, orderPhotos, orderSessionPath, photoSlots } from "../shared/ded-moroz.ts";
import { deliverOrderNotices } from "../shared/ded-moroz-notices.js";
import { getOrderPhoto, saveOrder } from "../shared/ded-moroz-cloud.js";
import { newStaffCredential } from "../shared/ded-moroz-staff.js";
import { submitPhotos } from "../components/ded-moroz/uploadPhotos.ts";
import { originalPartBytes } from "../shared/ded-moroz-originals.js";

const origin = "https://mishanya-show.com";
const api = origin + "/api/ded-moroz";
const upload = api + "/orders";
const staff = api + "/staff/orders";
const paymentMigration = readFileSync(new URL("../migrations/0014_ded_moroz_order_payment.sql", import.meta.url), "utf8");
const secondVideoMigration = readFileSync(new URL("../migrations/0015_ded_moroz_second_video.sql", import.meta.url), "utf8");
const attributionMigration = readFileSync(new URL("../migrations/0017_ded_moroz_order_attribution.sql", import.meta.url), "utf8");
const freePaymentMigration = readFileSync(new URL("../migrations/0018_ded_moroz_free_payment.sql", import.meta.url), "utf8");
const draft = {
  ...newDraft(), children_count: 2, city: "Хайфа", parentName: "Тест", whatsapp: "+972505550100",
  consent: true,
  children: [
    { ...newChild(), name: "Соня", stress: 1, gender: "girl", age: "1", fact_learned: "научилась бегать сама" },
    { ...newChild(), name: "Саша", stress: 1, gender: "boy", age: "7", fact_learned: "научился плавать в море" },
  ],
};

function fixture(t, { beforePaymentMigration = false } = {}) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(readFileSync(new URL("../migrations/0013_ded_moroz_orders.sql", import.meta.url), "utf8"));
  if (!beforePaymentMigration) {
    db.exec(paymentMigration);
    db.exec(secondVideoMigration);
    db.exec(attributionMigration);
    db.exec(freePaymentMigration);
  }
  db.exec(readFileSync(new URL("../migrations/0016_ded_moroz_staff_sessions.sql", import.meta.url), "utf8"));
  db.exec("PRAGMA foreign_keys=ON");
  const env = {
    GIFT_DATA_SECRET: "mock-encryption-key",
    TURNSTILE_SECRET_KEY: "mock-turnstile-key",
    DM_ACCESS_TEAM_DOMAIN: "example-test.cloudflareaccess.com",
    DM_ACCESS_AUD: "mock-orders-audience",
    DM_ACCESS_SERVICE_CLIENT_ID: "mock-video-assembly.access",
    DM_TELEGRAM_BOT_TOKEN: "123456:abcdefghijklmnopqrstuvwxyz",
    DM_TELEGRAM_CHAT_ID: "-100123456789",
    GIFT_DB: {
      prepare(sql) {
        const statement = db.prepare(sql);
        const bind = (...args) => {
          const values = args.map(arg => arg instanceof ArrayBuffer ? new Uint8Array(arg) : arg);
          return {
            first: async () => statement.get(...values) ?? null,
            all: async () => ({ results: statement.all(...values) }),
            run: async () => statement.run(...values),
            batchResult: () => ({ results: statement.all(...values) }),
          };
        };
        return { ...bind(), bind };
      },
      async batch(statements) {
        db.exec("BEGIN");
        try {
          const results = statements.map(statement => statement.batchResult());
          db.exec("COMMIT");
          return results;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
    },
  };
  return { db, env };
}

test("the payment migration preserves recorded payments without inferring payment from delivery", t => {
  const { db } = fixture(t, { beforePaymentMigration: true });
  const insert = db.prepare(
    "INSERT INTO dm_orders (request_key, season_year, created_at, ready_by, child_count, payload_ciphertext, photo_prefix, status, telegram_next_at) " +
    "VALUES (?, '2026', '', '', 1, '', ?, ?, 0)",
  );
  insert.run("old-paid", "old-upload-1", "paid");
  insert.run("old-delivered", "old-upload-2", "done");
  db.exec(paymentMigration);
  assert.deepEqual(db.prepare("SELECT status, payment_status FROM dm_orders ORDER BY id").all().map(row => ({ ...row })), [
    { status: "new", payment_status: "paid" },
    { status: "done", payment_status: "unmarked" },
  ]);
  db.exec(secondVideoMigration);
  db.exec(attributionMigration);
  insert.run("later-order", "later-upload", "review");
  db.exec("UPDATE dm_orders SET payment_status = 'unpaid', amount_ils = 175, utm_source = 'telegram' WHERE request_key = 'later-order'");
  const orders = () => db.prepare("SELECT * FROM dm_orders ORDER BY id").all();
  const before = orders();
  db.exec(freePaymentMigration);
  assert.deepEqual(orders(), before);
});

test("password access protects staff data and revokes sessions on sign-out, expiry and password rotation", async t => {
  const { db, env } = fixture(t);
  const call = (path, init) => onRequest({ env, request: new Request(origin + path, init) });
  const login = (credentials, source = origin, ip = "192.0.2.60", path = origin + orderSessionPath) => onRequest({
    env,
    request: new Request(path, {
      method: "POST", headers: { Origin: source, "CF-Connecting-IP": ip, "Content-Type": "application/json" },
      body: JSON.stringify({ login: credentials.login, password: credentials.password }),
    }),
  });
  const readSession = headers => call(orderSessionPath, { headers }).then(res => res.json());
  const credential = await newStaffCredential("editor@example.test");
  assert.deepEqual(await readSession(), { method: "access" });
  assert.equal((await login(credential)).status, 404);
  env.DM_STAFF_ACCOUNTS = JSON.stringify({ [credential.login]: credential.verifier });

  assert.deepEqual(await readSession(), { method: "password", signedIn: false });
  for (const suffix of ["", "/DM-2026-0001/child1_1.jpg", "/DM-2026-0001/edit", "/DM-2026-0001/zip"]) {
    const denied = await call(orderCabinetPath + suffix);
    assert.equal(denied.status, 401);
    assert.match(denied.headers.get("Cache-Control"), /no-store/);
  }
  assert.equal((await call(orderCabinetPath, { method: "POST", headers: { Origin: origin } })).status, 401);
  assert.equal((await login(credential, "https://other.example")).status, 403);
  const alternate = "https://mishanya-site.pages.dev";
  assert.equal((await login(credential, alternate, "192.0.2.60", alternate + orderSessionPath)).status, 404);
  const invalid = { ...credential, password: "x".repeat(32) };
  assert.equal((await login(invalid)).status, 401);

  const signIn = async () => {
    const res = await login({ ...credential, login: credential.login.toUpperCase() });
    assert.equal(res.status, 204);
    const cookie = res.headers.get("Set-Cookie");
    assert.match(cookie, /^__Host-dm-staff=[a-f0-9]{64}; Path=\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict$/);
    return { Cookie: cookie.split(";", 1)[0] };
  };
  const headers = await signIn();
  const stored = db.prepare("SELECT token_hash FROM dm_staff_sessions").get();
  assert.notEqual(stored.token_hash, headers.Cookie.split("=")[1]);
  assert.deepEqual(await readSession(headers), { method: "password", signedIn: true });
  const orders = await call(orderCabinetPath, { headers });
  assert.equal(orders.status, 200);
  assert.deepEqual(await orders.json(), []);
  assert.equal((await onRequest({ env, request: new Request(staff, { headers }) })).status, 403);
  assert.equal((await call(orderCabinetPath, { method: "POST", headers })).status, 403);
  assert.equal((await call(orderSessionPath, { method: "DELETE", headers })).status, 403);

  const loggedOut = await call(orderSessionPath, { method: "DELETE", headers: { ...headers, Origin: origin } });
  assert.equal(loggedOut.status, 204);
  assert.match(loggedOut.headers.get("Set-Cookie"), /Max-Age=0/);
  assert.equal((await call(orderCabinetPath, { headers })).status, 401);

  const expiring = await signIn();
  db.prepare("UPDATE dm_staff_sessions SET expires_at = 0").run();
  assert.equal((await call(orderCabinetPath, { headers: expiring })).status, 401);
  const rotating = await signIn();
  const replacement = await newStaffCredential(credential.login);
  env.DM_STAFF_ACCOUNTS = JSON.stringify({ [replacement.login]: replacement.verifier });
  assert.equal((await call(orderCabinetPath, { headers: rotating })).status, 401);

  const attempts = await Promise.all(Array.from({ length: 10 }, () => login(invalid, origin, "192.0.2.61")));
  assert.deepEqual(attempts.map(res => res.status).sort(), [...Array(8).fill(401), 429, 429]);
  assert.equal((await login(replacement, origin, "192.0.2.62")).status, 204);
});

const familyJpeg = new Blob([await sharp({ create: { width: 1000, height: 800, channels: 3, background: "#95b4c7" } }).jpeg().toBuffer()], { type: "image/jpeg" });

function orderForm(key, jpeg, payload = draft) {
  const form = new FormData();
  form.set("draft", JSON.stringify(payload));
  form.set("key", key);
  for (const slot of photoSlots(payload.children)) {
    form.set(slot.file, slot.kind === "family" ? familyJpeg : jpeg, slot.file);
  }
  return form;
}
async function submit(env, key, jpeg, turnstile = "pass", repeatKey, payload = draft, fields = {}) {
  const form = orderForm(key, jpeg, payload);
  form.set("turnstileToken", turnstile);
  if (repeatKey) form.set("repeatKey", repeatKey);
  for (const [field, value] of Object.entries(fields)) form.set(field, value);
  return onRequest({ env, request: new Request(upload, {
    method: "POST", headers: { Origin: origin, "CF-Connecting-IP": "192.0.2.1" }, body: form,
  }) });
}

async function testPortrait(width, height, visibleRows, offset = 0) {
  const pixels = Buffer.alloc(width * height * 3, 255);
  for (let y = offset; y < offset + visibleRows; y++) {
    pixels.fill(40 + (y % 150), y * width * 3, (y + 1) * width * 3);
  }
  const jpg = await sharp(pixels, { raw: { width, height, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
  return new Blob([jpg], { type: "image/jpeg" });
}

test("customer uploads reject partial or truncated JPEGs before writing any order", async t => {
  const { db, env } = fixture(t);
  t.mock.method(globalThis, "fetch", async () => Response.json({
    success: true, hostname: new URL(origin).hostname, action: "ded_moroz_order",
  }));
  const key = crypto.randomUUID();
  const normal = await testPortrait(900, 1300, 760, 240);
  const raw = new Uint8Array(await normal.arrayBuffer());
  const truncated = new Blob([raw.subarray(0, Math.floor(raw.length / 2)), raw.slice(-2)], { type: "image/jpeg" });
  for (const [file, expected] of [
    [await testPortrait(1182, 2560, 128), /не полностью/],
    [await testPortrait(1182, 2560, 239), /не полностью/],
    [await testPortrait(800, 1200, 0), /не полностью/],
    [truncated, /прочитать/],
  ]) {
    const response = await submit(env, key, file);
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, expected);
  }
  const partialFamily = await testPortrait(2560, 2068, 111);
  const rejected = await submit(env, key, normal, "pass", undefined, draft, { "family.jpg": partialFamily });
  assert.equal(rejected.status, 400);
  assert.match((await rejected.json()).error, /Семейное фото.*не полностью/);
  for (const table of ["dm_orders", "dm_photo_uploads", "dm_order_photo_parts"]) {
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM " + table).get().n, 0);
  }
  // A portrait with white margins and a centred subject still works on retry.
  assert.equal((await submit(env, key, normal)).status, 201);
});

test("the Pages API accepts all frame shapes and resolutions for each photo role", async t => {
  const { env } = fixture(t);
  t.mock.method(globalThis, "fetch", async () => Response.json({
    success: true, hostname: new URL(origin).hostname, action: "ded_moroz_order",
  }));
  const one = { ...draft, children_count: 1, children: draft.children.slice(0, 1) };
  const photos = {
    "child1_1.jpg": await testPortrait(320, 180, 180),
    "child1_2.jpg": await testPortrait(2560, 95, 95),
    "child1_3.jpg": await testPortrait(44, 44, 44),
    "family.jpg": await testPortrait(120, 450, 450),
  };
  const response = await submit(env, crypto.randomUUID(), photos["child1_1.jpg"], "pass", undefined, one, photos);
  assert.equal(response.status, 201);
  const result = await submit(env, crypto.randomUUID(), await testPortrait(739, 1600, 1600));
  assert.equal(result.status, 201);
});

test("the Pages API saves a single complete order, protects access and preserves the customer's phone", async t => {
  const { db, env } = fixture(t);
  const algorithm = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
  const signingKeys = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
  const jwk = { ...await crypto.subtle.exportKey("jwk", signingKeys.publicKey), kid: "mock-access-key" };
  let keysResponse = Response.redirect("https://example.invalid/keys");
  t.mock.method(globalThis, "fetch", async (address, options) => {
    const url = new URL(address);
    if (url.hostname === "challenges.cloudflare.com") return Response.json({
      success: options.body.get("response") === "pass",
      hostname: new URL(origin).hostname, action: "ded_moroz_order",
    });
    assert.equal(url.hostname, env.DM_ACCESS_TEAM_DOMAIN);
    assert.equal(options.redirect, "manual");
    return keysResponse.clone();
  });
  const sign = async (audience, validSeconds, identity = { email: "editor@example.test" }) => {
    const base64 = value => Buffer.from(JSON.stringify(value)).toString("base64url");
    const header = base64({ alg: "RS256", kid: jwk.kid });
    const body = base64({
      type: "app", aud: [audience], iss: "https://" + env.DM_ACCESS_TEAM_DOMAIN, ...identity,
      exp: Date.now() / 1000 + validSeconds,
    });
    const signature = await crypto.subtle.sign(algorithm, signingKeys.privateKey, new TextEncoder().encode(header + "." + body));
    return [header, body, Buffer.from(signature).toString("base64url")].join(".");
  };
  const jpeg = new Blob([await sharp({ create: { width: 800, height: 1000, channels: 3, background: "#8d5260" } }).jpeg().toBuffer()], { type: "image/jpeg" });
  const key = crypto.randomUUID();
  const readiness = await onRequest({ env, request: new Request(upload, { method: "HEAD" }) });
  assert.equal(readiness.status, 204);
  assert.equal(await readiness.text(), "");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_orders").get().n, 0);
  const invalid = await submit(env, key, jpeg, "bad");
  assert.equal(invalid.status, 400);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_order_photo_parts").get().n, 0);
  const attribution = { utm_source: "facebook", utm_campaign: "Новый год 2027", utm_content: "Объявление 04", fbclid: "test-click" };
  const wish = "Мы вами очень гордимся и любим вас!";
  const tooLong = await submit(env, key, jpeg, "pass", undefined, { ...draft, shared_fact: "я".repeat(55) + " " });
  assert.equal(tooLong.status, 400);
  assert.match((await tooLong.json()).error, /55 символов с пробелами/);
  const submitTagged = () => submit(env, key, jpeg, "pass", undefined, { ...draft, shared_fact: wish }, {
    ...attribution, utm_source: " facebook ", utm_medium: "ignore",
  });
  const [first, retry] = await Promise.all([submitTagged(), submitTagged()]);
  assert.equal(first.ok, true);
  assert.equal(retry.ok, true);
  const receipt = await first.json();
  assert.deepEqual(await retry.json(), receipt);
  assert.deepEqual(receipt, { order_id: receipt.order_id, amount_ils: 250 });
  const laterRetry = await submit(env, key, jpeg, "pass", undefined, draft, { utm_source: "another-campaign" });
  assert.deepEqual(await laterRetry.json(), receipt);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_order_photo_parts").get().n, 3);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_photo_uploads").get().n, 1);
  const raw = db.prepare("SELECT * FROM dm_orders").all();
  assert.equal(raw.length, 1);
  assert.ok(!raw[0].payload_ciphertext.includes(draft.whatsapp));
  for (const [field, value] of Object.entries(attribution)) assert.equal(raw[0][field], value);

  const order = staff + "/" + receipt.order_id;
  for (const path of [staff, order + "/child1_1.jpg", order + "/zip"]) {
    const denied = await onRequest({ env, request: new Request(path) });
    assert.equal(denied.status, 403);
    assert.match(denied.headers.get("Cache-Control"), /no-store/);
  }
  for (const invalidJwt of [await sign("another-application", 600), await sign(env.DM_ACCESS_AUD, -1)]) {
    const request = new Request(staff, { headers: { "Cf-Access-Jwt-Assertion": invalidJwt } });
    assert.equal((await onRequest({ env, request })).status, 403);
  }
  const headers = { "Cf-Access-Jwt-Assertion": await sign(env.DM_ACCESS_AUD, 600) };
  const call = (url, init) => onRequest({ env, request: new Request(url, { ...init, headers }) });
  assert.equal((await call(staff)).status, 403);
  keysResponse = Response.json({ keys: [jwk] });
  const [item] = await (await call(staff)).json();
  assert.equal(item.parent.whatsapp, draft.whatsapp);
  assert.equal(item.shared_fact, wish);
  assert.deepEqual(item.attribution, attribution);
  assert.equal(item.payment_status, "unpaid");
  assert.equal(Object.hasOwn(item, "ready_by"), false);
  assert.equal(Object.hasOwn(item, "parents_words"), false);
  assert.deepEqual(item.children.map(child => child.age), [1, 7]);
  const update = await call(order, { method: "PATCH", body: JSON.stringify({
    status: "review", video_url: "https://drive.google.com/file/d/demo/view",
  }) });
  assert.equal(update.status, 200);
  const withVideo = await update.json();
  assert.equal(withVideo.status, "review");
  assert.deepEqual(withVideo.attribution, attribution);
  const inline = await call(order, { method: "PATCH", body: JSON.stringify({ status: "in_work" }) });
  assert.equal(inline.status, 200);
  assert.deepEqual(await inline.json(), { ...withVideo, status: "in_work" });
  const patch = values => call(order, { method: "PATCH", body: JSON.stringify(values) });
  const delivery = await patch({ status: "done" });
  assert.equal(delivery.status, 200);
  const delivered = await delivery.json();
  assert.deepEqual(delivered, { ...withVideo, status: "done", payment_status: "unpaid" });
  assert.equal((await patch({ payment_status: "unknown" })).status, 400);
  const payment = await patch({ payment_status: "paid" });
  assert.equal(payment.status, 200);
  assert.deepEqual(await payment.json(), { ...delivered, payment_status: "paid" });
  const freePayment = await patch({ payment_status: "free" });
  assert.equal(freePayment.status, 200);
  assert.deepEqual(await freePayment.json(), { ...delivered, payment_status: "free" });
  assert.deepEqual(await (await call(staff)).json(), [{ ...delivered, payment_status: "free" }]);
  const clearPayment = await patch({ payment_status: "unpaid" });
  assert.deepEqual(await clearPayment.json(), delivered);
  const legacyPayment = await patch({ status: "paid" });
  assert.deepEqual(await legacyPayment.json(), { ...delivered, payment_status: "paid" });
  const cancel = await call(order, { method: "PATCH", body: JSON.stringify({
    status: "cancelled", video_url: "",
  }) });
  assert.equal(cancel.status, 200);
  const [cancelled] = await (await call(staff)).json();
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.payment_status, "paid");
  const photo = await call(order + "/child1_1.jpg");
  assert.equal(photo.headers.get("Content-Type"), "image/jpeg");
  assert.deepEqual(await photo.arrayBuffer(), await jpeg.arrayBuffer());
  const archive = await call(order + "/zip");
  assert.equal(archive.status, 200);
  const zipBytes = Buffer.from(await archive.arrayBuffer());
  assert.equal(zipBytes.readUInt32LE(), 0x04034b50);
  assert.ok(zipBytes.includes(Buffer.from(wish)));
  assert.equal(zipBytes.includes(Buffer.from(attribution.fbclid)), false);

  await t.test("the video assembly service can list, download and update orders", async () => {
    const identity = { common_name: env.DM_ACCESS_SERVICE_CLIENT_ID, sub: "" };
    const jwt = await sign(env.DM_ACCESS_AUD, 600, identity);
    const service = (url, init, assertion = jwt, config = env) => onRequest({ env: config, request: new Request(url, {
      ...init, headers: { "Cf-Access-Jwt-Assertion": assertion },
    }) });
    assert.equal((await service(staff)).status, 200);
    const zip = await service(order + "/zip");
    assert.equal(zip.headers.get("Content-Type"), "application/zip");
    const change = { status: "review", video_url: "https://example.test/demo-video" };
    const updated = await service(order, { method: "PATCH", body: JSON.stringify(change) });
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).video_url, change.video_url);
    assert.equal((await service(order, { method: "PATCH", body: JSON.stringify({ payment_status: "free" }) })).status, 403);
    assert.equal((await service(staff, { method: "POST" })).status, 403);
    assert.equal((await service(order + "/child1_1.jpg")).status, 403);
    assert.equal((await service(order + "/edit")).status, 403);
    assert.equal((await service(order + "/edit", { method: "PATCH" })).status, 403);
    assert.equal((await service(order, { method: "DELETE" })).status, 403);
    assert.equal((await service(staff, {}, jwt, { ...env, DM_ACCESS_SERVICE_CLIENT_ID: "" })).status, 403);
    const otherToken = await sign(env.DM_ACCESS_AUD, 600, { ...identity, common_name: "another-service.access" });
    assert.equal((await service(staff, {}, otherToken)).status, 403);
  });

  let time = Date.now();
  const notices = [];
  const options = { clock: () => time, request: async (url, request) => {
    assert.equal(new URL(url).hostname, "api.telegram.org");
    assert.equal(request.redirect, "manual");
    notices.push(JSON.parse(request.body));
    if (notices.length === 1) return Response.redirect("https://example.invalid/bot");
    if (notices.length === 2) {
      return Response.json({ ok: false, error_code: 429, parameters: { retry_after: 65 } }, { status: 429 });
    }
    return Response.json({ ok: true, result: { message_id: 5, chat: { id: Number(env.DM_TELEGRAM_CHAT_ID) } } });
  } };
  await deliverOrderNotices(env, options);
  assert.equal(notices.length, 1);
  assert.equal(db.prepare("SELECT telegram_sent_at FROM dm_orders").get().telegram_sent_at, null);
  time += 30_000;
  await deliverOrderNotices(env, options);
  assert.equal(notices.length, 2);
  assert.equal(db.prepare("SELECT telegram_sent_at FROM dm_orders").get().telegram_sent_at, null);
  time += 66_000;
  await Promise.all([deliverOrderNotices(env, options), deliverOrderNotices(env, options)]);
  assert.equal(notices.length, 3);
  assert.equal(notices[2].text, [
    "Новый заказ на видеопоздравление",
    "Заказ " + receipt.order_id,
    "Телефон: " + draft.whatsapp,
    "Детей в заказе — 2",
    "Открыть кабинет: https://mishanya-show.com/admin/ded-moroz",
  ].join("\n"));
  assert.ok(!notices[2].text.includes(draft.children[0].name));
  assert.equal(db.prepare("SELECT telegram_sent_at FROM dm_orders").get().telegram_sent_at, time);

  await t.test("staff create a complete order without a customer challenge and can safely retry", async () => {
    const manualKey = crypto.randomUUID();
    const post = body => call(staff, { method: "POST", body });
    const denied = await onRequest({ env, request: new Request(staff, {
      method: "POST", body: orderForm(manualKey, jpeg),
    }) });
    assert.equal(denied.status, 403);
    const incomplete = orderForm(manualKey, jpeg);
    incomplete.delete("family.jpg");
    assert.equal((await post(incomplete)).status, 400);
    assert.equal((await post(orderForm(manualKey, jpeg, { ...draft, consent: false }))).status, 400);
    assert.equal(db.prepare("SELECT count(*) AS n FROM dm_orders").get().n, 1);

    const result = await post(orderForm(manualKey, jpeg));
    assert.equal(result.status, 201);
    const manual = await result.json();
    assert.notEqual(manual.order_id, receipt.order_id);
    const replay = await post(orderForm(manualKey, jpeg));
    assert.equal(replay.status, 200);
    assert.deepEqual(await replay.json(), manual);
    assert.equal((await submit(env, manualKey, jpeg, "bad")).status, 400);
    const orders = await (await call(staff)).json();
    assert.equal(orders.length, 2);
    assert.equal(orders[0].order_id, manual.order_id);
    assert.equal(orders[0].status, "new");
    assert.equal(orders[0].payment_status, "unpaid");
    assert.equal(orders[0].parent.whatsapp, draft.whatsapp);
    assert.deepEqual(orders[0].children.map(c => c.name), draft.children.map(c => c.name));
    for (const { file: name, kind } of orderPhotos(orders[0])) {
      const stored = await call(staff + "/" + manual.order_id + "/" + name);
      assert.deepEqual(await stored.arrayBuffer(), await (kind === "family" ? familyJpeg : jpeg).arrayBuffer());
    }
  });

  await t.test("only staff can delete an order and its stored photos", async () => {
    assert.equal((await onRequest({ env, request: new Request(order, { method: "DELETE" }) })).status, 403);
    const crossSite = new Request(order, { method: "DELETE", headers: { ...headers, Origin: "https://example.test" } });
    assert.equal((await onRequest({ env, request: crossSite })).status, 403);

    const deleted = await call(order, { method: "DELETE" });
    assert.equal(deleted.status, 204);
    const remaining = await (await call(staff)).json();
    assert.equal(remaining.length, 1);
    assert.notEqual(remaining[0].order_id, receipt.order_id);
    const uploadId = raw[0].photo_prefix;
    assert.equal(db.prepare("SELECT count(*) AS n FROM dm_photo_uploads WHERE upload_id = ?").get(uploadId).n, 0);
    assert.equal(db.prepare("SELECT count(*) AS n FROM dm_order_photo_parts WHERE upload_id = ?").get(uploadId).n, 0);
    assert.equal(db.prepare("SELECT count(*) AS n FROM dm_order_photo_parts").get().n, 3);
    assert.equal((await call(order + "/child1_1.jpg")).status, 404);
    assert.equal((await call(order + "/zip")).status, 404);
  });

  await t.test("a first order grants one discounted video and keeps its price on retry", async () => {
    const firstKey = crypto.randomUUID();
    const firstResponse = await submit(env, firstKey, jpeg);
    assert.equal(firstResponse.status, 201);
    const first = await firstResponse.json();
    const mismatch = await submit(env, crypto.randomUUID(), jpeg, "pass", first.order_id, { ...draft, whatsapp: "+972505550101" });
    assert.equal(mismatch.status, 400);
    assert.match((await mismatch.json()).error, /WhatsApp из первого заказа/);
    const keys = [crypto.randomUUID(), crypto.randomUUID()];
    const orders = await Promise.all(keys.map(next => submit(env, next, jpeg, "pass", first.order_id)));
    assert.deepEqual(orders.map(response => response.status).sort(), [201, 409]);
    const winner = orders.findIndex(response => response.ok);
    const second = await orders[winner].json();
    assert.deepEqual(second, { order_id: second.order_id, amount_ils: 125, repeat_of: first.order_id });
    assert.notEqual(second.order_id, first.order_id);

    const repeated = await submit(env, keys[winner], jpeg, "bad", firstKey);
    assert.equal(repeated.status, 200);
    assert.deepEqual(await repeated.json(), second);
    assert.equal((await submit(env, crypto.randomUUID(), jpeg, "pass", keys[winner])).status, 409);
    assert.equal((await submit(env, crypto.randomUUID(), jpeg, "pass", crypto.randomUUID())).status, 409);
    const linked = (await (await call(staff)).json()).filter(item => item.repeat_of === first.order_id);
    assert.equal(linked.length, 1);
    assert.equal(linked[0].amount_ils, 125);
    assert.equal(db.prepare("SELECT count(*) AS n FROM dm_photo_uploads").get().n, 3);
  });

  await t.test("a single-child order needs its extra photo and includes it in the archive", async () => {
    const payload = { ...draft, children_count: 1, children: [draft.children[0]] };
    const key = crypto.randomUUID();
    const incomplete = orderForm(key, jpeg, payload);
    incomplete.delete("child1_3.jpg");
    const missing = await call(staff, { method: "POST", body: incomplete });
    assert.equal(missing.status, 400);
    assert.match((await missing.json()).error, /Ещё одно фото ребёнка/);

    const form = orderForm(key, jpeg, payload);
    form.set("child1_3.jpg", familyJpeg, "child1_3.jpg");
    form.set("utm_source", "not-an-online-order");
    const created = await call(staff, { method: "POST", body: form });
    assert.equal(created.status, 201);
    const { order_id: id } = await created.json();
    const item = (await (await call(staff)).json()).find(order => order.order_id === id);
    assert.equal(item.attribution, undefined);
    assert.deepEqual(item.children[0].photos, ["child1_1.jpg", "child1_2.jpg", "child1_3.jpg"]);
    assert.deepEqual(item.children[0].facts, [payload.children[0].fact_learned]);
    const extra = await call(staff + "/" + id + "/child1_3.jpg");
    assert.deepEqual(await extra.arrayBuffer(), await familyJpeg.arrayBuffer());
    const zip = await call(staff + "/" + id + "/zip");
    assert.equal(zip.status, 200);
    assert.ok(Buffer.from(await zip.arrayBuffer()).includes("child1_3.jpg"));
  });

  await t.test("staff can replace a portrait with a small landscape photo but cannot save a partial replacement", async () => {
    const created = await call(staff, { method: "POST", body: orderForm(crypto.randomUUID(), jpeg) });
    const { order_id: id } = await created.json();
    const target = staff + "/" + id;
    const snapshot = await (await call(target + "/edit")).json();
    const replace = file => {
      const form = new FormData();
      form.set("draft", JSON.stringify(orderEditDraft(snapshot.order)));
      form.set("revision", snapshot.revision);
      form.set("child1_1.jpg", file, "photo.jpg");
      return call(target + "/edit", { method: "PATCH", body: form });
    };
    const partial = await replace(await testPortrait(739, 1600, 90));
    assert.equal(partial.status, 400);
    assert.match((await partial.json()).error, /не полностью/);
    assert.deepEqual(await (await call(target + "/child1_1.jpg")).arrayBuffer(), await jpeg.arrayBuffer());
    const good = await testPortrait(310, 125, 125);
    assert.equal((await replace(good)).status, 200);
    assert.deepEqual(await (await call(target + "/child1_1.jpg")).arrayBuffer(), await good.arrayBuffer());
    assert.deepEqual(await (await call(target + "/child2_1.jpg")).arrayBuffer(), await jpeg.arrayBuffer());
  });

  await t.test("staff can edit a delivered order and replace photos without changing its progress", async () => {
    const created = await call(staff, { method: "POST", body: orderForm(crypto.randomUUID(), jpeg) });
    assert.equal(created.status, 201);
    const { order_id: id } = await created.json();
    const target = staff + "/" + id;
    const oldRow = db.prepare("SELECT * FROM dm_orders WHERE id = ?").get(Number(id.split("-").at(-1)));
    const snapshot = await (await call(target + "/edit")).json();
    const edits = orderEditDraft(snapshot.order);
    edits.amount = "180,50";
    edits.city = "Акко";
    edits.parentName = "Демо";
    edits.whatsapp = "050-555-0101";
    edits.email = "parent@example.test";
    Object.assign(edits.children[0], {
      name: "Милана", stress: 3, age: "16", fact_learned: "Научилась кататься", fact_kind: "Помогла соседке",
    });
    const portrait = new Blob([await sharp({
      create: { width: 820, height: 1000, channels: 3, background: "#497da2" },
    }).jpeg().toBuffer()], { type: "image/jpeg" });
    const edit = () => {
      const form = new FormData();
      form.set("draft", JSON.stringify(edits));
      form.set("revision", snapshot.revision);
      form.set("child1_1.jpg", portrait, "portrait.jpg");
      return call(target + "/edit", { method: "PATCH", body: form });
    };

    edits.shared_fact = "я".repeat(55) + " ";
    const tooLong = await edit();
    assert.equal(tooLong.status, 400);
    assert.match((await tooLong.json()).error, /55 символов с пробелами/);
    edits.shared_fact = "Мы гордимся вами!";
    const progress = { status: "done", payment_status: "paid", video_url: "https://example.test/ready-video" };
    assert.equal((await call(target, { method: "PATCH", body: JSON.stringify(progress) })).status, 200);
    const requests = await Promise.all([edit(), edit()]);
    assert.deepEqual(requests.map(result => result.status).sort(), [200, 409]);
    const saved = await requests.find(result => result.ok).json();
    assert.equal(saved.order_id, id);
    assert.equal(saved.amount_ils, 180.5);
    assert.equal(saved.status, progress.status);
    assert.equal(saved.payment_status, progress.payment_status);
    assert.equal(saved.video_url, progress.video_url);
    assert.equal(saved.consent, snapshot.order.consent);
    assert.equal(saved.city, "Акко");
    assert.equal(saved.shared_fact, edits.shared_fact);
    assert.deepEqual(saved.parent, { name: "Демо", whatsapp: "+972505550101", email: "parent@example.test" });
    assert.deepEqual(saved.children[0], {
      name: "Милана", name_stress: "МилАна", gender: "girl", age: 16, photos: ["child1_1.jpg"],
      facts: ["Научилась кататься", "Помогла соседке"],
    });
    assert.deepEqual(saved.children[1], snapshot.order.children[1]);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_photo_uploads WHERE upload_id = ? OR upload_id LIKE ?")
      .get(oldRow.photo_prefix, oldRow.photo_prefix + ":%").n, 1);
    assert.deepEqual(await getOrderPhoto(env, oldRow, "child1_1.jpg"), await portrait.arrayBuffer());
    const original = await call(target + "/family.jpg");
    assert.deepEqual(await original.arrayBuffer(), await familyJpeg.arrayBuffer());

    const archive = Buffer.from(await (await call(target + "/zip")).arrayBuffer());
    assert.ok(archive.includes(Buffer.from(await portrait.arrayBuffer())));
    assert.ok(archive.includes(Buffer.from('"amount_ils": 180.5')));
    assert.ok(archive.includes(Buffer.from("Помогла соседке")));
    assert.ok(archive.includes(Buffer.from(edits.shared_fact)));
    assert.equal((await call(target, { method: "DELETE" })).status, 204);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_photo_uploads WHERE upload_id LIKE ?")
      .get(oldRow.photo_prefix + ":%").n, 0);
  });
});

test("the customer and staff forms keep exact originals through retries, ZIP export and partial edits", async t => {
  const { env, db } = fixture(t);
  const user = await newStaffCredential("staff");
  env.DM_STAFF_ACCOUNTS = JSON.stringify({ [user.login]: user.verifier });
  const client = (path, init, cookie = "") => onRequest({ env, request: new Request(new URL(path, origin), {
    ...init, headers: { Origin: origin, "CF-Connecting-IP": "192.0.2.70", Cookie: cookie, ...init?.headers },
  }) });
  const login = await client(orderSessionPath, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(user),
  });
  const cookie = login.headers.get("Set-Cookie").split(";")[0];
  const admin = (path, init) => client(path, init, cookie);
  let checks = 0, lost = false;
  t.mock.method(globalThis, "fetch", async (address, init) => {
    if (address.startsWith("https://challenges.cloudflare.com")) {
      checks++;
      return Response.json({ success: init.body.get("response") === "pass", hostname: new URL(origin).hostname, action: "ded_moroz_order" });
    }
    const res = address.startsWith(orderCabinetPath) ? await admin(address, init) : await client(address, init);
    if (!lost && address.endsWith("part=1")) {
      lost = true;
      throw new Error("Lost response after writing the second part");
    }
    return res;
  });
  const slots = photoSlots(draft.children).map(slot => slot.file);
  const image = sharp({ create: { width: 2800, height: 500, channels: 3, background: "#6079ac" } });
  const bytes = [
    await image.clone().png({ compressionLevel: 0 }).toBuffer(),
    await image.clone().withMetadata({ orientation: 6 }).jpeg({ quality: 97 }).toBuffer(),
    await image.clone().webp().toBuffer(),
  ];
  assert.ok(bytes[0].length > 3 * originalPartBytes);
  const photos = Object.fromEntries(slots.map((file, i) => [file, { original: new Blob([bytes[i]]), preview: familyJpeg }]));
  const key = crypto.randomUUID();
  const create = () => {
    const form = new FormData();
    form.set("key", key);
    form.set("draft", JSON.stringify(draft));
    form.set("turnstileToken", "pass");
    return submitPhotos(upload, "POST", form, photos, slots, false);
  };
  const created = await create();
  assert.equal(created.status, 201);
  const { order_id } = await created.json();
  assert.equal((await (await create()).json()).order_id, order_id);
  assert.equal(checks, 1);
  assert.ok(lost);
  const target = orderCabinetPath + "/" + order_id;
  const read = (file, suffix = "?original=1") => admin(target + "/" + file + suffix).then(r => r.arrayBuffer()).then(data => Buffer.from(data));
  assert.equal((await client(target + "/" + slots[0] + "?original=1")).status, 401);
  assert.deepEqual(await read(slots[0], ""), Buffer.from(await familyJpeg.arrayBuffer()));
  for (const [i, file] of slots.entries()) assert.deepEqual(await read(file), bytes[i]);
  const original = await admin(target + "/" + slots[0] + "?original=1");
  assert.equal(original.headers.get("Content-Disposition"), 'attachment; filename="child1_1.png"');
  await original.body.cancel();
  const parts = db.prepare("SELECT content FROM dm_order_photo_parts WHERE filename = 'original:child1_1.jpg'").all();
  assert.equal(parts.length, Math.ceil(bytes[0].length / originalPartBytes));
  assert.ok(!Buffer.from(parts[0].content).includes(bytes[0].subarray(0, 64)));
  const snapshot = await (await admin(target + "/edit")).json();
  const edit = new FormData();
  edit.set("revision", snapshot.revision);
  edit.set("draft", JSON.stringify(orderEditDraft(snapshot.order)));
  bytes[1] = await image.clone().tiff().toBuffer();
  photos[slots[1]].original = new Blob([bytes[1]]);
  const saved = await submitPhotos(target + "/edit", "PATCH", edit, photos, [slots[1]], false);
  assert.equal(saved.status, 200);
  const zip = await read("zip", "");
  for (const [i, file] of slots.entries()) {
    assert.deepEqual(await read(file), bytes[i]);
    assert.ok(zip.includes(bytes[i]));
  }
  assert.ok(zip.includes('"child1_1.png"') && zip.includes('"child2_1.tiff"') && zip.includes('"family.webp"'));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_photo_uploads").get().n, 1);
});

test("a missing original, invalid ticket or incomplete part cannot publish an order", async t => {
  const { env, db } = fixture(t);
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, hostname: new URL(origin).hostname, action: "ded_moroz_order" }));
  const post = (address, body, headers) => onRequest({ env, request: new Request(address, {
    method: "POST", body, headers: { Origin: origin, "CF-Connecting-IP": "192.0.2.72", ...headers },
  }) });
  const form = orderForm(crypto.randomUUID(), familyJpeg);
  const slots = photoSlots(draft.children).map(slot => slot.file);
  form.set("turnstileToken", "pass");
  form.set("originals", JSON.stringify(Object.fromEntries(slots.map(name => [name, { size: familyJpeg.size, ext: "jpg" }]))));
  const { ticket } = await (await post(upload + "?upload=begin", form)).json();
  const part = (name, bytes, token = ticket) => post(api + "/photos?file=" + name + "&part=0", bytes, { "X-Photo-Upload": token });
  assert.equal((await part(slots[0], familyJpeg, "bad")).status, 400);
  assert.equal((await part(slots[0], familyJpeg.slice(0, 10))).status, 400);
  assert.equal((await part("photo1.jpg", familyJpeg)).status, 400);
  assert.equal((await part(slots[0], familyJpeg)).status, 204);
  form.set("ticket", ticket);
  assert.equal((await post(upload, form)).status, 400);
  assert.equal(db.prepare("SELECT count(*) AS n FROM dm_orders").get().n, 0);
});

test("large photos survive D1 chunking and a partial upload can be retried", async t => {
  const { db, env } = fixture(t);
  const file = new Blob([Buffer.alloc(3 * 1024 * 1024, 173)], { type: "image/jpeg" });
  const files = photoSlots(draft.children).map(() => file);
  const key = crypto.randomUUID();
  db.exec("CREATE TRIGGER fail_photo BEFORE INSERT ON dm_order_photo_parts WHEN NEW.filename = 'child2_1.jpg' AND NEW.part = 2 BEGIN SELECT RAISE(ABORT, 'test'); END");
  await assert.rejects(saveOrder(env, draft, key, files), /фотографии/);
  for (const table of ["dm_orders", "dm_photo_uploads", "dm_order_photo_parts"]) {
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM " + table).get().n, 0);
  }
  db.exec("DROP TRIGGER fail_photo");
  const receipt = await saveOrder(env, draft, key, files);
  const row = db.prepare("SELECT * FROM dm_orders WHERE id = ?").get(receipt.id);
  const stored = db.prepare("SELECT content FROM dm_order_photo_parts WHERE part = 0 LIMIT 1").get().content;
  assert.ok(stored.byteLength < 2_000_000);
  assert.notDeepEqual(stored.slice(0, 100), new Uint8Array(100).fill(173));
  for (const name of ["child1_1.jpg", "child2_1.jpg", "family.jpg"]) {
    assert.deepEqual(await getOrderPhoto(env, row, name), await file.arrayBuffer());
  }
  db.prepare("INSERT INTO dm_photo_uploads (upload_id, expires_at) VALUES ('abandoned', 1)").run();
  db.prepare("INSERT INTO dm_order_photo_parts VALUES ('abandoned', 'photo1.jpg', 0, X'00')").run();
  await deliverOrderNotices({ ...env, DM_TELEGRAM_BOT_TOKEN: "" });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_order_photo_parts WHERE upload_id = 'abandoned'").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM dm_photo_uploads").get().n, 1);
});
