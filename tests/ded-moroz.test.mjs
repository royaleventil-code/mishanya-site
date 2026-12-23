import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { allDraftIssues, cities, maxPhotos, newChild, newDraft, orderEditDraft, orderEditIssues, orderEditPhotos, orderFromDraft, orderPhotoPattern, orderPhotos, orderWithEdits, photoSlots, validateDraft, whatsappContactDigits } from "../shared/ded-moroz.ts";
import { decodePhoto, orderStore, zipFiles } from "../scripts/ded-moroz-files.mjs";
import { createTelegramOrderNotifier, loadTelegramSettings, saveTelegramSettings, setupChats } from "../scripts/ded-moroz-telegram.mjs";
import { formatOrderNotice } from "../shared/ded-moroz-telegram.js";

const testBotSettings = { token: "123456789:" + "x".repeat(35), chatId: "-1001234567890", threadId: 15 };
const draft = (count = 2) => ({
  ...newDraft(), children_count: count, children: ["соня", "миша", "лаша", "лиза", "инна"].slice(0,count).map((name,i) => ({
    ...newChild(), name, stress: i === 4 ? 0 : 1, gender: i % 2 ? "boy" : "girl", age: i ? "14" : "1",
    fact_learned: "научилась плавать в море",
  })), city: "Ноф-ха-Галиль", shared_fact: "Помогали бабушке весь год",
  parentName: "Анна", whatsapp: "050-123-4567", consent: true,
});
async function pictures(count) {
  const make = (width, height) => sharp({ create: { width, height, channels: 3, background: "#775544" } }).png().toBuffer();
  const [portrait, family] = await Promise.all([make(800,920), make(1024,800)]);
  return photoSlots(draft(count).children).map(slot => ["family", "extra"].includes(slot.kind) ? family : portrait);
}
test("the quiz uses the selected template for every family size", () => {
  assert.ok(validateDraft(newDraft(),0).count);
  const photoCounts = [4, 3, 4, 5];
  for (const count of [1, 2, 3, 4]) {
    const d = draft(count);
    assert.deepEqual(allDraftIssues(d), {});
    const order = orderFromDraft(d, "DM-2026-0001", new Date());
    assert.equal(order.children_count, count);
    assert.equal(order.children[0].name_stress, "СОня");
    assert.equal(order.shared_fact, d.shared_fact);
    assert.deepEqual(order.children.map(c => c.facts.length), Array(count).fill(count <= 2 ? 1 : 0));
    const files = orderPhotos(order).map(slot => slot.file);
    assert.equal(files.length, photoCounts[count - 1]);
    assert.deepEqual(files, photoSlots(d.children).map(slot => slot.file));
    assert.equal(order.parent.whatsapp, "+972501234567");
    assert.equal(Object.hasOwn(order,"ready_by"),false);
    assert.equal(Object.hasOwn(order,"parents_words"),false);
  }
  assert.equal(maxPhotos, Math.max(...photoCounts));
  assert.equal(allDraftIssues(draft(5)).count, "Выберите от одного до четырёх детей.");
});
test("each child needs explicit stress, valid age and a distinct spoken name", () => {
  const d = draft(); d.children[0].stress = -1;
  assert.ok(validateDraft(d,1)["child-0-stress"]);
  d.children[0].name = d.children[1].name = "Саша"; d.children[0].stress = d.children[1].stress = 1;
  assert.ok(validateDraft(d,1)["child-0-distinction"]);
  d.children[0].distinction = "старший"; d.children[1].distinction = "младший";
  assert.deepEqual(validateDraft(d,1),{});
  assert.equal(orderFromDraft(d,"DM-2026-0001",new Date()).children[0].name_stress, "САша старший");
  for (const age of ["0", "15", "18", "42"]) {
    d.children[0].age = age;
    assert.equal(validateDraft(d,1)["child-0-age"], undefined);
    assert.equal(orderFromDraft(d,"DM-2026-0001",new Date()).children[0].age, Number(age));
  }
  for (const age of ["", "-1", "1.5", "3e1", "9007199254740992"]) {
    d.children[0].age = age; assert.ok(validateDraft(d,1)["child-0-age"]);
  }
  assert.ok(validateDraft({...d,whatsapp:"050-12"},4).whatsapp);
  assert.equal(whatsappContactDigits("+1 (202) 555-0147"), "12025550147");
});
test("individual book entries accept up to 55 characters including spaces for each child", () => {
  const d = draft(1);
  const child = d.children[0];
  child.fact_learned = "Рисует с папой.\nЛюбит תל אביב! ❤️";
  assert.deepEqual(allDraftIssues(d), {});
  assert.deepEqual(orderFromDraft(d, "DM-2026-0001", new Date()).children[0].facts, [child.fact_learned]);

  child.fact_learned = " \n ";
  assert.deepEqual(Object.keys(validateDraft(d, 1)), ["child-0-fact_learned"]);
  const two = draft(2);
  for (const child of two.children) child.fact_learned = "а".repeat(53) + " я";
  assert.deepEqual(allDraftIssues(two), {});
  for (const child of two.children) child.fact_learned += " ";
  assert.deepEqual(Object.keys(allDraftIssues(two)), ["child-0-fact_learned", "child-1-fact_learned"]);
});
test("one spoken wish per family allows 55 characters including spaces on creation and edit", () => {
  const full = "а".repeat(53) + " я";
  for (const count of [1, 2, 3, 4]) {
    const family = { ...draft(count), shared_fact: full };
    for (const age of ["1", "2", "3"]) {
      family.children[0].age = age;
      assert.deepEqual(allDraftIssues(family), {});
    }
    const order = orderFromDraft(family, "DM-2026-0002", new Date());
    assert.equal(order.shared_fact, full);
    const edits = orderEditDraft(order);
    assert.equal(edits.shared_fact, full);
    for (const shared_fact of [full + " ", "Любим вас!\nМама и папа", 55]) {
      assert.ok(allDraftIssues({ ...family, shared_fact }).shared_fact);
      assert.ok(orderEditIssues(order, { ...edits, shared_fact }).shared_fact);
    }
    assert.equal(!!validateDraft({ ...family, shared_fact: "  " }, 2).shared_fact, count === 3);
    edits.shared_fact = count === 1 ? "Мы тобой очень гордимся и любим тебя!" : "Мы вами очень гордимся и любим вас!";
    assert.deepEqual(orderEditIssues(order, edits), {});
    const { kept } = orderEditPhotos(order, edits, new Set());
    const saved = orderWithEdits(order, edits, kept);
    assert.equal(saved.shared_fact, edits.shared_fact);
    assert.deepEqual(saved.children, order.children);
    assert.equal(orderWithEdits(saved, { ...edits, shared_fact: "" }, kept).shared_fact, "");
  }
});
test("the city list uses the current name and older drafts still submit", () => {
  const currentName = "Ноф-ха-Галиль";
  const formerOption = "Назарет-Иллит (Ноф-ха-Галиль)";
  assert.ok(cities.includes(currentName));
  assert.ok(!cities.includes(formerOption));

  const saved = { ...draft(), city: formerOption };
  assert.deepEqual(allDraftIssues(saved), {});
  assert.equal(orderFromDraft(saved, "DM-2026-0001", new Date()).city, currentName);
});
test("photo labels describe the scene and older archives retain their files", () => {
  const labels = ["Портрет", "Фото любимого занятия", "Ещё одно фото ребёнка", "Семейное фото"];
  assert.deepEqual(photoSlots(draft(1).children).map(s => s.label), labels);
  assert.deepEqual(orderPhotos(orderFromDraft(draft(1), "DM-2026-0001", new Date())).map(s => s.label), labels);
  assert.deepEqual(photoSlots(draft(2).children).map(s => s.label), ["Портрет · соня", "Портрет · миша", "Семейное фото"]);
  const oldSingle = orderFromDraft(draft(1), "DM-2026-0001", new Date());
  oldSingle.children[0].photos.pop();
  assert.deepEqual(orderPhotos(oldSingle).map(slot => slot.file), ["child1_1.jpg", "child1_2.jpg", "family.jpg"]);
  const oldFive = orderFromDraft(draft(5), "DM-2026-0002", new Date());
  assert.equal(orderPhotos(oldFive).length, 6);
  assert.ok(orderPhotos(oldFive).every(slot => orderPhotoPattern.test(slot.file)));
  const legacy = { photos:{portrait:"photo1.jpg",activity:"photo2.jpg",drawing:"photo3.jpg",family:"photo4.jpg"} };
  assert.deepEqual(orderPhotos(legacy).map(s => s.file), Object.values(legacy.photos));
});
test("small, panoramic and vertical photos in different formats retain the whole frame", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = orderStore(root);
  const inputs = [[300, 140, "webp"], [960, 80, "png"], [48, 48, "gif"], [90, 240, "tiff"]];
  const files = await Promise.all(inputs.map(([width, height, format]) =>
    sharp({ create: { width, height, channels: 3, background: "#367793" } }).toFormat(format).toBuffer()));
  const order = await store.create(draft(1), randomUUID(), files);
  for (const [i, slot] of photoSlots(draft(1).children).entries()) {
    const meta = await sharp(await store.photo(order.order_id, slot.file)).metadata();
    assert.deepEqual([meta.width, meta.height, meta.format], [...inputs[i].slice(0, 2), "jpeg"]);
    assert.deepEqual(await store.original(order.order_id, slot.file), [slot.file.replace(".jpg", "." + inputs[i][2]), files[i]]);
  }
});
test("orders for one to four children reach matching folders and survive a retry", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-test-")); t.after(() => rm(root,{recursive:true,force:true}));
  const store = orderStore(root);
  await assert.rejects(decodePhoto(Buffer.from("text file in disguise")), /прочитать фотографию/);
  for (const count of [1, 2, 3, 4]) {
    const d = draft(count), key = randomUUID(), photos = await pictures(count);
    await assert.rejects(store.create(d,key,[...photos.slice(0,-1), Buffer.from("bad")]));
    const [first, retry] = await Promise.all([store.create(d,key,photos), store.create(d,key,photos)]);
    assert.equal(first.order_id,retry.order_id);
    const folder = path.join(root,"orders",first.order_id);
    const data = JSON.parse(await readFile(path.join(folder,"order.json"),"utf8"));
    const files = data.children.flatMap(c => c.photos).concat(data.family_photo);
    assert.equal(data.children_count,count);
    assert.equal(data.shared_fact, d.shared_fact);
    assert.equal("request_id" in data,false);
    assert.deepEqual((await readdir(folder)).sort(), ["order.json", ...files.flatMap(file => ["preview-" + file, file.replace(".jpg", ".png")])].sort());
    for (const [i, file] of files.entries()) assert.deepEqual(await readFile(path.join(folder, file.replace(".jpg", ".png"))), photos[i]);
    assert.equal(data.children[0].facts.length, count <= 2 ? 1 : 0);
    await store.update(first.order_id,{payment_reported:"Bit"}); await store.update(first.order_id,{status:"cancelled"});
    assert.equal((await store.read(first.order_id)).status,"cancelled");
    const archive=await zipFiles([["order.json",await readFile(path.join(folder,"order.json"))]]);
    assert.equal(archive.readUInt32LE(0),0x04034b50); assert.equal(archive.readUInt32LE(archive.length-22),0x06054b50);
    await assert.rejects(store.photo(first.order_id,"../order.json"), /не найдено/);
  }
});

test("editing legacy orders retains their pronunciation, good deeds and saved photo layout", () => {
  const order = orderFromDraft(draft(1), "DM-2026-0001", new Date());
  const legacy = {
    ...order, children: [{ name: "Инна", name_pronounce: "Инна", age: 5, gender: "girl", fact_learned: "а".repeat(70), fact_kind: "Помогла дедушке" }],
    parents_words: "Мы тобой гордимся! ".repeat(3), photos: { portrait: "photo1.jpg", activity: "photo2.jpg", drawing: "photo3.jpg", family: "photo4.jpg" },
  };
  delete legacy.family_photo;
  delete legacy.shared_fact;
  const edits = orderEditDraft(legacy);
  edits.amount = "210";
  assert.equal(edits.children[0].stress, 0);
  assert.deepEqual(orderEditIssues(legacy, edits), {});
  const { kept } = orderEditPhotos(legacy, edits, new Set());
  const edited = orderWithEdits(legacy, edits, kept);
  assert.equal(edited.amount_ils, 210);
  assert.deepEqual(edited.children, legacy.children);
  assert.deepEqual(edited.photos, legacy.photos);
  assert.equal(edited.parents_words, legacy.parents_words);
  assert.ok(orderEditIssues(legacy, { ...edits, parents_words: "я".repeat(56) }).parents_words);
  edits.parents_words = "Мы тебя любим!";
  assert.equal(orderWithEdits(legacy, edits, kept).parents_words, edits.parents_words);
  edits.children[0].fact_learned = "б".repeat(56);
  assert.ok(orderEditIssues(legacy, edits)["child-0-fact_learned"]);
  edits.children[0].fact_learned = "б".repeat(55);
  assert.deepEqual(orderEditIssues(legacy, edits), {});
  assert.equal(orderWithEdits(legacy, edits, kept).children[0].fact_learned, edits.children[0].fact_learned);
  const olderFive = orderFromDraft(draft(5), "DM-2026-0002", new Date());
  assert.deepEqual(orderEditIssues(olderFive, orderEditDraft(olderFive)), {});
});

test("changing family size requires new photos and keeps the current order if one upload fails", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-edit-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = orderStore(root);
  const { order_id: id } = await store.create(draft(), randomUUID(), await pictures(2));
  const before = await store.archive(id);
  const edits = orderEditDraft(before.order);
  edits.children_count = 3;
  edits.children.push(draft(3).children[2]);
  edits.shared_fact = "Вместе построили домик";
  edits.amount = "160";

  await assert.rejects(store.edit(id, "initial", edits, new Map()), /Портрет · Лаша/);
  const replacement = await sharp({ create: { width: 800, height: 950, channels: 3, background: "#25648e" } }).jpeg().toBuffer();
  const files = new Map([["child1_1.jpg", replacement], ["child3_1.jpg", Buffer.from("invalid image")]]);
  await assert.rejects(store.edit(id, "initial", edits, files), /прочитать фотографию/);
  assert.deepEqual(await store.archive(id), before);
  assert.ok(!(await readdir(path.join(root, "orders", id))).some(name => name.startsWith("photos-")));

  files.set("child3_1.jpg", replacement);
  const saved = await store.edit(id, "initial", edits, files);
  assert.equal(saved.order_id, id);
  assert.equal(saved.amount_ils, 160);
  assert.equal(saved.shared_fact, "Вместе построили домик");
  const after = await store.archive(id);
  assert.deepEqual(after.files.map(([name]) => name), ["child1_1.jpg", "child2_1.png", "child3_1.jpg", "family.png"]);
  assert.deepEqual(after.files[0][1], replacement);
  assert.deepEqual(after.files[2][1], replacement);
  assert.notDeepEqual(after.files[0][1], before.files[0][1]);
  assert.deepEqual(after.files[3][1], before.files[2][1]);
  await assert.rejects(store.edit(id, "initial", edits, new Map()), { status: 409 });
});

test("a discounted order retains its own price and the first order number", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-second-video-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = orderStore(root);
  const photos = await pictures(2);
  const firstKey = randomUUID();
  const first = await store.create(draft(), firstKey, photos);
  const secondKey = randomUUID();
  await assert.rejects(store.create({ ...draft(), whatsapp: "050-123-4568" }, randomUUID(), photos, { repeatKey: first.order_id }), /WhatsApp из первого заказа/);
  const second = await store.create(draft(), secondKey, photos, { repeatKey: firstKey });
  assert.equal(first.amount_ils, 250);
  assert.equal(second.amount_ils, 125);
  assert.equal(second.repeat_of, first.order_id);
  assert.deepEqual(await store.create(draft(), secondKey, photos, { repeatKey: firstKey }), second);
  await assert.rejects(store.create(draft(), randomUUID(), photos, { repeatKey: firstKey }), { status: 409 });
  await assert.rejects(store.create(draft(), randomUUID(), photos, { repeatKey: secondKey }), { status: 409 });
  assert.ok(formatOrderNotice(second).includes("К оплате — 125 ₪. Второй ролик к заказу " + first.order_id));
});

test("the local store reads legacy payment marks and updates payment separately", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-payment-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = orderStore(root);
  const { order_id: id } = await store.create(draft(), randomUUID(), await pictures(2));
  assert.equal((await store.read(id)).payment_status, "unpaid");
  await store.update(id, { status: "paid", payment_status: undefined });
  const legacyPaid = await store.read(id);
  assert.equal(legacyPaid.status, "new");
  assert.equal(legacyPaid.payment_status, "paid");
  await store.update(id, { status: "done", payment_status: undefined });
  assert.equal((await store.read(id)).payment_status, "unmarked");
  const delivered = await store.update(id, { payment_status: "unpaid" });
  assert.equal(delivered.status, "done");
  assert.equal(delivered.payment_status, "unpaid");
});

test("local deletion removes the order folder and state without reusing its number", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-delete-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = orderStore(root, { telegramNotifications: true });
  const photos = await pictures(2);
  const first = await store.create(draft(), randomUUID(), photos);
  await assert.rejects(store.remove("../orders"), { status: 404 });
  await store.remove(first.order_id);
  await store.remove(first.order_id);
  assert.deepEqual(await store.list(), []);
  assert.deepEqual(await readdir(path.join(root, "orders")), []);
  assert.deepEqual(await readdir(path.join(root, "order-state")), []);
  const next = await store.create(draft(), randomUUID(), photos);
  assert.notEqual(next.order_id, first.order_id);
});

test("a free-form phone stays on one line in the group message", () => {
  const order = orderFromDraft(draft(), "DM-2026-0002", new Date());
  order.parent.whatsapp = "  +972\n  50-123-4567  ";
  assert.equal(formatOrderNotice(order).split("\n")[2], "Телефон: +972 50-123-4567");
  order.parent.whatsapp = "9".repeat(5000);
  assert.ok(formatOrderNotice(order).length < 4096);
  order.parent.whatsapp = "";
  assert.equal(formatOrderNotice(order).split("\n")[2], "Телефон: не указан");
});

test("Telegram setup recognizes matching group messages and channel posts", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-telegram-config-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  assert.equal(await loadTelegramSettings(root), null);
  await saveTelegramSettings(root, testBotSettings);
  assert.deepEqual(await loadTelegramSettings(root), testBotSettings);
  await assert.rejects(saveTelegramSettings(root, { ...testBotSettings, chatId: "234567890" }), /Настройки Telegram/);
  assert.deepEqual(await loadTelegramSettings(root), testBotSettings);

  const command = "/dm_connect@example_bot example-code";
  const update = { message: {
    text: command,
    chat: { id: Number(testBotSettings.chatId), type: "supergroup", title: "Проверочная группа" },
    is_topic_message: true,
    message_thread_id: testBotSettings.threadId,
  } };
  assert.deepEqual(setupChats([
    { message: { ...update.message, chat: { id: 1, type: "private" } } },
    { message: { ...update.message, text: "/dm_connect@example_bot old-code" } },
    update,
    update,
  ], command), [{ chatId: testBotSettings.chatId, threadId: 15, title: "Проверочная группа" }]);

  const channel = { id: -1009876543210, type: "channel", title: "Проверочный канал" };
  const post = { channel_post: { chat: channel, text: command } };
  assert.deepEqual(setupChats([post], "/dm_connect@example_bot old-code"), []);
  assert.deepEqual(setupChats([post], command), [
    { chatId: String(channel.id), threadId: undefined, title: channel.title },
  ]);
});

test("saved orders queue a Telegram notice, retry after a failure and send once after a confirmed response", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "greeting-telegram-orders-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const photos = await pictures(2);
  const older = await orderStore(root).create(draft(), randomUUID(), photos);
  const store = orderStore(root, { telegramNotifications: true });
  const key = randomUUID();
  await assert.rejects(store.create(draft(), key, [photos[0], photos[1], Buffer.from("bad")]));
  assert.equal((await store.list()).length, 1);
  const [order, replay] = await Promise.all([1, 2].map(() => store.create(draft(), key, photos)));
  assert.equal(order.order_id, replay.order_id);
  assert.equal(order.telegram_notification.attempts, 0);
  assert.equal((await store.read(older.order_id)).telegram_notification, undefined);

  let now = Date.now() + 1000;
  const sent = [];
  const request = async (url, options) => {
    assert.equal(new URL(url).hostname, "api.telegram.org");
    assert.ok(url.endsWith("/sendMessage"));
    sent.push(JSON.parse(options.body));
    if (sent.length === 1) return Response.json({
      ok: false, error_code: 429, parameters: { retry_after: 65 },
    }, { status: 429 });
    return Response.json({ ok: true, result: { message_id: 34, chat: { id: Number(testBotSettings.chatId) } } });
  };
  const options = { request, clock: () => now, log: () => {} };
  const notify = createTelegramOrderNotifier(store, testBotSettings, options);
  await Promise.all([notify(), notify(), notify()]);
  assert.equal(sent.length, 1);
  assert.deepEqual((await store.read(order.order_id)).telegram_notification, { attempts: 1, nextAttemptAt: now + 65000 });
  const notifyAfterRestart = createTelegramOrderNotifier(orderStore(root), testBotSettings, options);
  await notifyAfterRestart();
  assert.equal(sent.length, 1);
  now += 65000;
  await Promise.all([notifyAfterRestart(), notifyAfterRestart()]);
  assert.equal(sent.length, 2);
  assert.equal((await store.read(order.order_id)).telegram_notification.messageId, 34);
  assert.equal(sent[1].chat_id, testBotSettings.chatId);
  assert.equal(sent[1].message_thread_id, testBotSettings.threadId);
  assert.equal(sent[1].text, [
    "Новый заказ на видеопоздравление",
    "Заказ " + order.order_id,
    "Телефон: " + order.parent.whatsapp,
    "Детей в заказе — 2",
    "Открыть кабинет: https://mishanya-show.com/admin/ded-moroz",
  ].join("\n"));
  assert.ok(!sent[1].text.includes(older.order_id));
  for (const privateValue of [order.parent.name, order.children[0].name, order.children[0].facts[0], "child1_1.jpg"]) {
    assert.ok(!sent[1].text.includes(privateValue));
  }
  await notifyAfterRestart();
  assert.equal(sent.length, 2);
});
