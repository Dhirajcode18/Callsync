import { loadEnvFile } from "node:process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
import {provisionFixtureWorkspace} from "./platform-fixture.mjs";
loadEnvFile(".env.local");
const url=new URL(process.env.DATABASE_URL);
assert.equal(url.hostname,"127.0.0.1");
assert.equal(url.pathname,"/business_os");
const db=new pg.Client({connectionString:url.href});
const base=process.env.CHECK_API_BASE || "http://127.0.0.1:3000/api/";
const slug="check-"+randomUUID();
const email=slug+"@example.invalid";
const password=randomUUID();
let cookie="";
async function request(path,body,status=200,method=body?"POST":"GET"){
  const res=await fetch(base+path,{method,headers:{"Content-Type":"application/json",cookie},body:JSON.stringify(body)});
  assert.equal(res.status,status,path+" returned "+res.status);
  if(res.headers.has("set-cookie")) cookie=res.headers.get("set-cookie").split(";")[0];
  return res.json();
}
await db.connect();
try {
  assert.equal((await request("health")).dbConnected,true);
  await request("bootstrap",undefined,401);
  await provisionFixtureWorkspace(db,base,request,{name:"Check workspace",slug,email,password,adminName:"Test User"});
  const expectedOrgId=(await request("bootstrap")).data.organization.id;
  const workspace=await request("onboarding",{expectedOrgId,fullName:"Test User",phone:"1234567890",stages:[{name:"First"}]});
  assert.equal(workspace.mode,"postgres");
  const agent=(await request("agents/voice/profile",{action:"create",profile:{
    name:"Aarohi",industry:"Clinic",business:"Test",voice:"simran",language:"en-IN",goal:"Demo",opening:"",steps:[],facts:"",
  }},200,"PUT")).agent;
  const path="agents/actions";
  assert.equal((await fetch(base+path)).status,401);
  for(const page of ["agents/voice","crm/appointments","agents/history"]){
    const response=await fetch(new URL("/"+page,base),{headers:{cookie},redirect:"manual"});
    assert.equal(response.status,200,page);
  }
  const day=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
  const block={action:"slots",provider:"Test provider",start:day+"T10:00",count:3};
  assert.equal((await request(path,block)).added,3);
  assert.equal((await request(path,{...block,provider:"TEST PROVIDER"})).added,0);
  const {slots}=await request(path);
  assert.equal(slots.length,3);
  const history="agents/history";
  const historyId=randomUUID();
  const one=history+"?id="+historyId;
  const sample={id:historyId,name:"Test agent",agentId:agent.id,channel:"voice",started:new Date().toISOString(),
    seconds:31,outcome:"completed",language:"en-IN",transcript:[{speaker:"You",text:"Test"}],recordConsent:true};
  const file=Buffer.from("1a45dfa30001","hex");
  async function store(entry,status,audio=true){
    const form=new FormData();
    form.append("session",JSON.stringify(entry));
    if(audio)form.append("audio",new Blob([file],{type:"audio/webm"}),"call.webm");
    const res=await fetch(base+history,{method:"POST",headers:{cookie},body:form});
    assert.equal(res.status,status,await res.text());
  }
  assert.equal((await fetch(base+history)).status,401);
  await store({...sample,recordConsent:false},400);
  await store({...sample,agentId:randomUUID()},404);
  await store(sample,200);
  await store(sample,200);
  const local={...sample,id:randomUUID(),channel:"local",seconds:0,recordConsent:false};
  await store(local,200,false);
  await request(history+"?id="+local.id,{sarvam:1,livekit:null},404,"PATCH");
  assert.deepEqual((await request(one)).transcript,sample.transcript);
  const audio=await fetch(base+one+"&audio",{headers:{cookie}});
  assert.equal(audio.headers.get("content-type"),"audio/webm");
  assert.deepEqual(Buffer.from(await audio.arrayBuffer()),file);
  await request(one,{sarvam:-1,livekit:null},400,"PATCH");
  await request(one,{sarvam:0.1234,livekit:null},200,"PATCH");
  const all=await request(history);
  assert.equal(all.length,2);
  assert.equal(all.find(e=>e.id===historyId).sarvam,0.1234);
  assert(!("transcript" in all[0]));
  const original=cookie;
  const secondSlug="check-"+randomUUID();
  const otherEmail=secondSlug+"@example.invalid";
  try{
    cookie="";
    await provisionFixtureWorkspace(db,base,request,{
      name:"Other workspace",slug:secondSlug,email:otherEmail,password,adminName:"Other User",
    });
    assert.deepEqual(await request(history),[]);
    await request(one,undefined,404);
    await request(one+"&audio",undefined,404);
    await request(one,{sarvam:1,livekit:null},404,"PATCH");
    assert.equal((await fetch(base+one,{method:"DELETE",headers:{cookie,"x-confirm-delete":"yes"}})).status,404);
  }finally{
    cookie=original;
    await db.query("DELETE FROM organizations WHERE slug=$1 AND id IN (SELECT org_id FROM users WHERE email=$2)",[secondSlug,otherEmail]);
    await db.query("DELETE FROM accounts WHERE email=$1",[otherEmail]);
  }
  await request(one,undefined,400,"DELETE");
  const input={action:"commit",kind:"book",agent:{id:agent.id,revision:agent.revision,published:false},
    historyId,requestId:randomUUID(),confirm:true,customer:{name:"Test Guest",phone:"9000000000",email:"",notes:"Test appointment"},slot:slots[0].id};
  await request(path,{...input,historyId:randomUUID()},409);
  await request(path,{...input,confirm:false},400);
  await request(path,{...input,agent:{...input.agent,revision:agent.revision+1}},409);
  await request(path,{...input,kind:"followup",due:"2000-01-01T10:00"},409);
  assert.equal((await db.query("SELECT id FROM contacts WHERE org_id=$1",[workspace.orgId])).rowCount,0);
  await request(path,{...input,slot:randomUUID()},409);
  const send=body=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json",cookie},body:JSON.stringify(body)});
  const second={...input,requestId:randomUUID(),customer:{...input.customer,phone:"9000000001"}};
  const results=await Promise.all([send(input),send(second)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const winner=results[0].ok?input:second;
  const receipt=await results.find(r=>r.ok).json();
  assert(receipt.appointment_id);
  assert.equal((await request(path,winner)).id,receipt.id);
  await request(path,{action:"remove",slot:slots[0].id},409);
  const next={...winner,customer:{...winner.customer,phone:"+91"+winner.customer.phone}};
  for(const kind of ["lead","handoff","followup"]){
    const r=await request(path,{...next,kind,requestId:randomUUID(),due:day+"T12:15"});
    assert.equal(r.lead_id,receipt.lead_id);
    if(kind==="handoff")assert(r.ticket_id);
    if(kind==="followup")assert(r.task_id);
  }
  assert.equal((await request(path)).activity.length,4);
  assert.deepEqual((await request(history)).find(e=>e.id===historyId).actions.sort(),["book","followup","handoff","lead"]);
  await request(path,{action:"cancel",appointment:receipt.appointment_id,confirm:true});
  assert((await request(history)).find(e=>e.id===historyId).actions.includes("cancelledBooking"));
  assert.equal((await fetch(base+one,{method:"DELETE",headers:{cookie,"x-confirm-delete":"yes"}})).status,200);
  await request(one+"&audio",undefined,404);
  await request(one,undefined,404);
  assert.equal((await request(path)).activity.length,4);
  console.log("Passed history upload, consent, retrieval, usage, outcomes, cancellation and deletion.");
  assert.equal((await request(path)).slots[0].appointment_id,null);
  await request(path,{action:"remove",slot:slots[0].id});
  assert.equal((await request(path)).slots.length,2);
  const {rows:[counts]}=await db.query("SELECT (SELECT COUNT(*) FROM contacts WHERE org_id=$1)::int contacts,(SELECT COUNT(*) FROM leads WHERE org_id=$1)::int leads",[workspace.orgId]);
  assert.deepEqual(counts,{contacts:1,leads:1});
  console.log("Passed: availability, double booking, replay, CRM deduplication, tasks, handoff, cancellation and closing slots.");
} finally {
  await db.query("DELETE FROM organizations WHERE slug=$1 AND id IN (SELECT org_id FROM users WHERE email=$2)",[slug,email]);
  await db.query("DELETE FROM accounts WHERE email=$1",[email]);
  await db.end();
}
