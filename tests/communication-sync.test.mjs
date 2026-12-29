import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { pollLanguages } from "../shared/communication-sync.js";

const field = "UF_CRM_MSG_LANG";
function setup() {
  const sql = new DatabaseSync(":memory:");
  const wrap = (q,args=[]) => ({
    bind: (...a) => wrap(q,a), all: () => ({results:sql.prepare(q).all(...args)}),
    first: () => sql.prepare(q).get(...args), run: () => ({meta:sql.prepare(q).run(...args)}),
  });
  const env = {GIFT_DB:{prepare:q=>wrap(q),batch:rows=>rows.map(r=>r.run())},CRM_LANGUAGE_SYNC:"on", BITRIX_WEBHOOK_URL:"mock"};
  const contact={ID:"7", [field]:"1448",LEAD_ID:"0"};
  const deal={ID:"8",[field]:"",CONTACT_ID:"7",CATEGORY_ID:"2",CLOSED:"N",IS_RECURRING:"N"};
  const other={...deal,ID:"9",CATEGORY_ID:"0"};
  const old={...deal,ID:"10",CLOSED:"Y"};
  const template={...deal,ID:"11",IS_RECURRING:"Y"};
  const lead={ID:"20",CONTACT_ID:"7",STATUS_SEMANTIC_ID:"P",[field]:""};
  const store={contact:[contact],deal:[deal,other,old,template],lead:[lead]};
  const writes=[];
  let t=Date.now();
  const call=async(method,params)=>{
    const [,kind,...tail]=method.split(".");
    const row=store[kind].find(c=>c.ID===params.id);
    switch(tail.join(".")){
      case "get":return {...row};
      case "list":return store[kind].filter(c=>Object.entries(params.filter).every(([k,v])=>{
        if(k==="!"+field) return !!c[field];
        if(k===">ID") return Number(c.ID)>v;
        if(k==="@LEAD_ID") return v.includes(c.LEAD_ID);
        if(k.includes("DATE_MODIFY"))return true;
        return c[k]===v;
      }));
      case "contact.items.get":return row.links||[{CONTACT_ID:row.CONTACT_ID}];
      case "update":
        assert.deepEqual(Object.keys(params.fields),[field]);
        writes.push([kind,row.ID,params.fields[field]]);
        Object.assign(row,params.fields);
        return true;
      default:throw new Error("Unexpected method "+method);
    }
  };
  return {contact,deal,other,old,template,lead,writes,env,sql,store,run:()=>pollLanguages(env,t+=60000,call)};
}

test("propagates HE, manual RU in a deal, HE in contact and a repeat copy; no repeated writes",async()=>{
  const s=setup();
  assert.equal((await s.run()).updated,3);
  assert.equal(s.deal[field],"1452");
  assert.equal(s.lead[field],"1444");
  assert.equal((await s.run()).updated,0);
  s.deal[field]="1450";
  assert.equal((await s.run()).updated,3);
  assert.equal(s.contact[field],"1446");
  assert.equal(s.other[field],"1450");
  s.contact[field]="1448";
  await s.run();
  assert.equal(s.deal[field],"1452");
  const copy={...s.deal,ID:"19",RECURRING_ID:"11",[field]:"1450"};
  s.store.deal.push(copy);
  await s.run();
  assert.equal(copy[field],"1452");
  assert.equal(s.old[field],"");
  assert.equal(s.template[field],"");
});
test("does not replace explicit choice on cleared field or unrelated edits",async()=>{
  const s=setup(); await s.run(); s.contact[field]=""; s.deal.DATE_MODIFY="changed";
  await s.run(); assert.equal(s.contact[field],"1448");
  s.lead[field]="1442"; await s.run();
  assert.equal(s.contact[field],"1446"); assert.equal(s.deal[field],"1450");
});
test("holds multiple recipients and conflicting edits, never merges on phone",async()=>{
  const s=setup(); s.deal.links=[{CONTACT_ID:"7"},{CONTACT_ID:"12"}];
  assert.equal((await s.run()).held,1);
  delete s.deal.links; s.deal[field]="1450";
  assert.equal((await s.run()).held,1); assert.equal(s.writes.length,0);
});
test("converted lead seeds a new contact and does not override a later contact edit",async()=>{
  const s=setup(); s.contact.LEAD_ID="20";s.contact[field]="";s.lead[field]="1444";
  s.lead.STATUS_SEMANTIC_ID="S";s.lead.CONTACT_ID="0";s.lead.links=[];
  await s.run(); assert.equal(s.contact[field],"1448");
  s.contact[field]="1446";await s.run();await s.run();
  assert.equal(s.deal[field],"1450");assert.equal(s.lead[field],"1444");
});
test("empty language uses Russian without touching any record, off performs no call",async()=>{
  const s=setup();s.contact[field]="";await s.run();assert.deepEqual(s.writes,[]);
  s.env.CRM_LANGUAGE_SYNC="off";s.contact[field]="1448"; assert.equal(await s.run(),undefined);
  assert.deepEqual(s.writes,[]);
});
