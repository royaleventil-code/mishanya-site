// This worker only synchronizes the language preference. No communication or stage calls.
import { bitrixCall } from "./rsvp-bitrix-service.js";

const FIELD = "UF_CRM_MSG_LANG";
const enums = {
  contact: { ru: "1446", he: "1448" },
  deal: { ru: "1450", he: "1452" },
  lead: { ru: "1442", he: "1444" },
};
const kinds = Object.keys(enums);
const verifiedId = (value) => /^[1-9]\d*$/.test(String(value)) ? String(value) : "";
const key = (kind, id) => kind + ":" + id;
const bind = (db, sql, ...params) => db.prepare(sql).bind(...params);

function readLanguage(kind, raw) {
  if (raw == null || raw === "" || raw === false || Number(raw) === 0) return "";
  const entry = Object.entries(enums[kind]).find(([, id]) => id === String(raw));
  if (!entry) throw new Error("language_schema_changed");
  return entry[0];
}

function card(kind, row) {
  if (!row || !verifiedId(row.ID) || !Object.hasOwn(row, FIELD)) throw new Error("language_record_unreadable");
  return {
    kind, id: String(row.ID), key: key(kind, row.ID), lang: readLanguage(kind, row[FIELD]),
    contact: kind === "contact" ? String(row.ID) : verifiedId(row.CONTACT_ID),
    lead: verifiedId(row.LEAD_ID), changed: row.DATE_MODIFY || "",
    copy: !!verifiedId(row.RECURRING_ID),
    template: row.IS_RECURRING === "Y" || (kind === "deal" && /^РС(?:\s|$)/iu.test(row.TITLE || "")),
    active: kind === "contact" || (kind === "lead" ? row.STATUS_SEMANTIC_ID === "P"
      : row.CLOSED === "N" && ["0","2"].includes(String(row.CATEGORY_ID))),
  };
}

// A record update (including a date edit) is not evidence of a language choice.
// Resolve genuine manual changes against the last confirmed family snapshot.
export function decideLanguage(cards, previous) {
  const owner = cards.find(c => c.kind === "contact");
  const choices = new Set();
  let remembered = "";
  for (const c of cards) {
    const old = previous.get(c.key);
    if (old?.contact_id && old.contact_id !== c.contact) throw new Error("language_binding_changed");
    if (c.kind === "contact") remembered = old?.lang || "";
    if (!c.lang || c.template || c.lang === old?.lang) continue;
    if (!old && c.copy && owner?.lang) continue;
    if (!old && !c.active && owner?.lang) continue;
    choices.add(c.lang);
  }
  if (!owner?.lang && !choices.size && !remembered) {
    for (const c of cards) if (c.lang && !c.template) choices.add(c.lang);
  }
  if (choices.size > 1) throw new Error("language_simultaneous_choices");
  const lang = [...choices][0] || owner?.lang || remembered || "";
  return { lang, targets: lang ? cards.filter(c => c.active && !c.template && c.lang !== lang) : [] };
}

const projection = {
  contact: ["ID", FIELD, "DATE_MODIFY", "LEAD_ID"],
  lead: ["ID", FIELD, "DATE_MODIFY", "CONTACT_ID", "STATUS_SEMANTIC_ID"],
  deal: ["ID", FIELD, "DATE_MODIFY", "CONTACT_ID", "LEAD_ID", "TITLE", "CLOSED", "CATEGORY_ID", "IS_RECURRING", "RECURRING_ID"],
};

async function page(call, kind, where, last = 0) {
  const list = await call("crm." + kind + ".list", {
    filter: { ...where, ">ID": last }, order: { ID: "ASC" }, start: -1, select: projection[kind],
  });
  if (!Array.isArray(list)) throw new Error("language_list_unreadable");
  return list.map(row => card(kind, row));
}

async function get(call, kind, id) {
  const item = card(kind, await call("crm." + kind + ".get", { id }));
  if (item.id !== String(id)) throw new Error("language_id_changed");
  if (kind !== "contact") {
    const links = await call("crm." + kind + ".contact.items.get", { id });
    if (!Array.isArray(links)) throw new Error("language_no_bindings");
    const ids = new Set([item.contact, ...links.map(r => verifiedId(r.CONTACT_ID))].filter(Boolean));
    if (ids.size > 1) throw new Error("language_ambiguous_contact");
    item.contact = [...ids][0] || "";
  }
  return item;
}

async function family(call, id) {
  const owner = await get(call, "contact", id);
  const linked = [owner];
  for (const kind of ["deal","lead"]) {
    const where = kind === "deal" ? { CLOSED:"N", IS_RECURRING:"N" } : { STATUS_SEMANTIC_ID:"P" };
    const items = await page(call, kind, { ...where, CONTACT_ID:id });
    if (items.length >= 50) throw new Error("language_check_large_family");
    for (const c of items) {
      if (c.template || !c.active) continue;
      if (c.contact !== id) throw new Error("language_ambiguous_contact");
      linked.push(c);
    }
  }
  // A converted lead can have lost its direct contact binding.
  if (owner.lead && !linked.some(c => c.kind === "lead" && c.id === owner.lead)) {
    const lead = await get(call, "lead", owner.lead);
    if (lead.contact && lead.contact !== id) throw new Error("language_ambiguous_conversion");
    if (!lead.active || lead.contact === id) linked.push({ ...lead, contact:id });
  }
  return linked;
}

export async function syncFamily(db, call, id) {
  if (!verifiedId(id)) throw new Error("language_invalid_contact");
  const cards = await family(call, id);
  const saved = await bind(db,"SELECT item, lang, contact_id FROM crm_language_seen WHERE contact_id = ?",id).all();
  const previous = new Map(saved.results.map(row => [row.item, row]));
  const { lang, targets } = decideLanguage(cards, previous);
  if (!lang) return 0;
  // Verify all actual recipients, including the source of the manual edit, before the first write.
  for (const c of cards) {
    if (c.kind === "contact" || !c.active) continue;
    const item = await get(call, c.kind, c.id);
    if (item.contact !== id || item.lang !== c.lang || item.changed !== c.changed || !item.active || item.template)
      throw new Error("language_concurrent_edit");
    if (!previous.has(c.key)) {
      const older = await bind(db, "SELECT contact_id FROM crm_language_seen WHERE item = ?",c.key).first();
      if (older && older.contact_id !== id) throw new Error("language_binding_changed");
    }
  }
  for (const target of targets) {
    const current = await get(call, target.kind, target.id);
    if (current.contact !== id || current.lang !== target.lang || current.changed !== target.changed ||
        !current.active || current.template) throw new Error("language_concurrent_edit");
    const result = await call("crm." + target.kind + ".update", {
      id:target.id, fields:{ [FIELD]:enums[target.kind][lang] },
    });
    if (result !== true) throw new Error("language_update_failed");
    const confirmed = await get(call, target.kind, target.id);
    if (confirmed.contact !== id || confirmed.lang !== lang || !confirmed.active || confirmed.template)
      throw new Error("language_readback_failed");
    target.lang = lang;
  }
  await db.batch(cards.map(c => bind(db,
    "INSERT INTO crm_language_seen(item,contact_id,lang) VALUES(?,?,?) ON CONFLICT(item) DO UPDATE SET lang=excluded.lang WHERE contact_id=excluded.contact_id",
    c.key, id, c.lang)));
  return targets.length;
}

async function initialize(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS crm_language_seen(item TEXT PRIMARY KEY, contact_id TEXT NOT NULL, lang TEXT NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS crm_language_family ON crm_language_seen(contact_id)"),
    db.prepare("CREATE TABLE IF NOT EXISTS crm_language_jobs(contact_id TEXT PRIMARY KEY, due INTEGER NOT NULL, error TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS crm_language_scan(kind TEXT PRIMARY KEY, since TEXT, through TEXT, last_id INTEGER DEFAULT 0, locked_until INTEGER DEFAULT 0)"),
  ]);
}

// Each page and its cursor are persisted atomically. A held family cannot stop the scan.
async function discover(db, call, kind, now) {
  const cursor = await bind(db, "SELECT * FROM crm_language_scan WHERE kind=?",kind).first();
  const timestamp = n => new Date(n).toISOString().replace(/\.\d{3}Z$/, "+00:00");
  const through = cursor?.through || timestamp(now-15000);
  const where = cursor?.since ? { ">=DATE_MODIFY":cursor.since, "<=DATE_MODIFY":through } : { ["!"+FIELD]:false };
  const list = await page(call,kind,where,cursor?.last_id || 0);
  const ids = new Set(list.filter(c => c.active && !c.template && c.contact).map(c=>c.contact));
  if (kind === "lead") {
    const converted = list.filter(c => !c.active && c.lang && !c.contact);
    if (converted.length) {
      const owners = await page(call, "contact", { "@LEAD_ID": converted.map(c => c.id) });
      for (const lead of converted) {
        const candidates = owners.filter(c => c.lead === lead.id);
        if (owners.length < 50 && candidates.length === 1) ids.add(candidates[0].id);
      }
    }
  }
  const more = list.length === 50;
  const next = more ? (cursor?.since || null) : timestamp(Date.parse(through)-3000);
  const statements = [...ids].map(id => bind(db,
      "INSERT INTO crm_language_jobs(contact_id,due) VALUES(?,?) ON CONFLICT(contact_id) DO UPDATE SET due=MIN(due,excluded.due)", id, now));
  statements.push(bind(db,
    "INSERT INTO crm_language_scan(kind,since,through,last_id) VALUES(?,?,?,?) ON CONFLICT(kind) DO UPDATE SET since=excluded.since,through=excluded.through,last_id=excluded.last_id",
    kind,next,more ? through : null,more ? Number(list.at(-1).id) : 0));
  await db.batch(statements);
}

export async function pollLanguages(env, now=Date.now(), call=(method,args)=>bitrixCall(env,method,args)) {
  const db = env.GIFT_DB;
  if (!db || env.CRM_LANGUAGE_SYNC !== "on" || !env.BITRIX_WEBHOOK_URL) return;
  await initialize(db);
  const lock=await bind(db, "INSERT INTO crm_language_scan(kind,locked_until) VALUES('lock',?) ON CONFLICT(kind) DO UPDATE SET locked_until=excluded.locked_until WHERE locked_until<=?",now+120000,now).run();
  if (lock.meta.changes !== 1) return;
  let updated=0, held=0;
  try {
    for (const kind of kinds) await discover(db,call,kind,now);
    const jobs=await bind(db,"SELECT contact_id FROM crm_language_jobs WHERE due<=? ORDER BY due,contact_id LIMIT 5",now).all();
    for (const {contact_id:id} of jobs.results) {
      try {
        updated+=await syncFamily(db,call,id);
        await bind(db,"DELETE FROM crm_language_jobs WHERE contact_id=?",id).run();
      } catch (e) {
        const code=/^language_[a-z_]+$/.test(e?.message) ? e.message : "language_remote_error";
        await bind(db,"UPDATE crm_language_jobs SET error=?,due=? WHERE contact_id=?",code,now+900000,id).run();
        held++;
        console.warn("CRM language synchronization held",code);
      }
    }
    return {updated,held};
  } finally {
    await bind(db,"UPDATE crm_language_scan SET locked_until=0 WHERE kind='lock' AND locked_until=?",now+120000).run();
  }
}
