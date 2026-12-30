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
  let t=Date.parse("2026-12-30T07:00:00Z");
  const hooks={};
  const call=async(method,params)=>{
    const [,kind,...tail]=method.split(".");
    if (method==="crm.lead.list" && params.filter[">=DATE_CREATE"]) hooks.onCreationScan?.();
    const row=store[kind].find(c=>c.ID===params.id);
    switch(tail.join(".")){
      case "get":hooks.onGet?.(kind,row);return {...row};
      case "list":return store[kind].filter(c=>Object.entries(params.filter).every(([k,v])=>{
        if(k==="!"+field) return !!c[field];
        if(k===">ID") return Number(c.ID)>v;
        if(k==="@LEAD_ID") return v.includes(c.LEAD_ID);
        if(k===">=DATE_CREATE")return Date.parse(c.DATE_CREATE)>=Date.parse(v);
        if(k==="<=DATE_CREATE")return Date.parse(c.DATE_CREATE)<=Date.parse(v);
        if(k.includes("DATE_MODIFY"))return true;
        return c[k]===v;
      })).slice(0,50);
      case "contact.items.get":return row.links||[{CONTACT_ID:row.CONTACT_ID}];
      case "update":
        assert.deepEqual(Object.keys(params.fields),[field]);
        writes.push([kind,row.ID,params.fields[field]]);
        Object.assign(row,params.fields);
        hooks.afterWrite?.(kind,row);
        return true;
      default:throw new Error("Unexpected method "+method);
    }
  };
  function addLead(id,extra={}) {
    const row={...lead,ID:String(id),CONTACT_ID:"0",[field]:"",DATE_CREATE:new Date(t+10000).toISOString(),...extra};
    store.lead.push(row);
    return row;
  }
  return {contact,deal,other,old,template,lead,writes,env,sql,store,hooks,addLead,run:()=>pollLanguages(env,t+=60000,call)};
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

test("fills only new open blank leads once, including standalone leads, without backfilling",async()=>{
  const s=setup();s.contact[field]="";
  const prior=s.addLead(21);
  await s.run();
  const fresh=s.addLead(22);
  const linked=s.addLead(23,{CONTACT_ID:"7"});
  const hebrew=s.addLead(24,{[field]:"1444"});
  s.addLead(25,{STATUS_SEMANTIC_ID:"S"});
  s.addLead(26,{STATUS_SEMANTIC_ID:"F"});
  s.addLead(27,{[field]:"1442"});
  s.addLead(28,{DATE_CREATE:"2026-12-30T10:01:59+03:00"});
  prior.DATE_MODIFY="newer";
  assert.equal((await s.run()).updated,2);
  assert.deepEqual(s.writes,[["lead","22","1442"],["lead","23","1442"]]);
  assert.equal(hebrew[field],"1444");
  assert.equal(prior[field],"");
  assert.equal(fresh[field],"1442"); assert.equal(linked[field],"1442");
  assert.equal((await s.run()).updated,1);
  assert.deepEqual(s.writes.at(-1),["lead","28","1442"]);
  assert.equal((await s.run()).updated,0);
  for(const c of [s.lead,s.contact,s.deal,s.other])assert.equal(c[field],"");
});

test("Hebrew already saved on the contact wins immediately or after a late binding",async()=>{
  const s=setup();await s.run();s.writes.length=0;
  const linked=s.addLead(21,{CONTACT_ID:"7"});
  const standalone=s.addLead(22);
  await s.run();
  assert.equal(linked[field],"1444");assert.equal(standalone[field],"1442");
  standalone.CONTACT_ID="7";await s.run();
  assert.equal(standalone[field],"1444");
  assert.equal(s.contact[field],"1448");
  assert.deepEqual(s.writes,[["lead","21","1444"],["lead","22","1442"],["lead","22","1444"]]);
  standalone[field]="1442";await s.run();
  assert.equal(s.contact[field],"1446"); assert.equal(s.deal[field],"1450");
});

test("a default is not a preference on conversion, but a manual Hebrew selection still propagates",async()=>{
  const s=setup();s.contact[field]="";await s.run();
  const lead=s.addLead(21);await s.run();
  lead.STATUS_SEMANTIC_ID="S";s.contact.LEAD_ID="21";await s.run();
  assert.deepEqual(s.writes,[["lead","21","1442"]]);
  assert.equal(s.contact[field],"");assert.equal(s.other[field],"");
  const linked=s.addLead(22,{CONTACT_ID:"7"});await s.run();
  linked[field]="1444";await s.run();
  assert.equal(s.contact[field],"1448");assert.equal(s.other[field],"1452");
  assert.equal(lead[field],"1442");
});

test("an edit to Hebrew between discovery and write is preserved; two contacts hold the job",async()=>{
  const s=setup();s.contact[field]="";await s.run();
  const first=s.addLead(21);
  const second=s.addLead(22,{links:[{CONTACT_ID:"7"},{CONTACT_ID:"15"}]});
  let reads=0;
  s.hooks.onGet=(kind,row)=>{if(kind==="lead" && row.ID==="21" && ++reads===2)row[field]="1444";};
  assert.equal((await s.run()).held,1);
  assert.deepEqual(s.writes,[]);
  assert.equal(first[field],"1444");assert.equal(second[field],"");
});

test("a timeout after a successful update cannot reset Hebrew when binding later",async()=>{
  const s=setup();await s.run();s.writes.length=0;
  const fresh=s.addLead(21);
  s.hooks.afterWrite=()=>{throw new Error("timeout");};
  assert.equal((await s.run()).held,1);
  delete s.hooks.afterWrite;
  fresh.CONTACT_ID="7";await s.run();
  assert.equal(fresh[field],"1444");assert.equal(s.contact[field],"1448");
  assert.deepEqual(s.writes,[["lead","21","1442"],["lead","21","1444"]]);
});

test("queues more than one page of new leads without losing or duplicating writes",async()=>{
  const s=setup();s.contact[field]="";await s.run();
  for(let i=0;i<51;i++)s.addLead(100+i);
  for(let i=0;i<12;i++)assert.equal((await s.run()).held,0);
  assert.equal(s.writes.length,51);
  assert.equal(new Set(s.writes.map(w=>w[1])).size,51);
  assert.ok(s.writes.every(([k,,lang])=>k==="lead" && lang==="1442"));
});

test("a failed creation scan retries the same page and leaves normal edits running",async()=>{
  const s=setup();await s.run();
  const fresh=s.addLead(21);
  s.hooks.onCreationScan=()=>{throw new Error("network");};
  s.deal[field]="1450";
  assert.equal((await s.run()).held,1);
  assert.equal(s.contact[field],"1446");
  assert.equal(fresh[field],"");
  delete s.hooks.onCreationScan;
  assert.equal((await s.run()).updated,1);
  assert.equal(fresh[field],"1442");
});

test("a lead linked to an existing Hebrew deal inherits it before any RU write",async()=>{
  const s=setup();s.contact[field]="";await s.run();
  const fresh=s.addLead(21,{CONTACT_ID:"7"});
  s.other[field]="1452";
  await s.run();
  assert.equal(fresh[field],"1444");
  assert.ok(s.writes.every(([, ,lang])=>["1444","1448","1452"].includes(lang)));
});
