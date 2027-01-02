import { loadEnvFile } from "node:process";
import { createHmac, randomUUID } from "node:crypto";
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
  const signIn=await provisionFixtureWorkspace(db,base,request,{name:"Check workspace",slug,email,password,adminName:"Test User"});
  const expectedOrgId=(await request("bootstrap")).data.organization.id;
  const workspace=await request("onboarding",{expectedOrgId,fullName:"Test User",phone:"1234567890",stages:[{name:"First"}]});
  assert.equal(workspace.mode,"postgres");
  const page=await fetch("http://127.0.0.1:3000/agents/voice",{headers:{cookie}});
  assert.equal(page.status,200);
  const path='agents/voice/profile';
  const p={business:'Local Check',industry:'Salon',goal:'Explain hours',facts:'Open at nine',language:'en-IN',voice:'priya',name:'Helper',opening:'Hello',steps:['Greet','Help']};
  const save=(action,agent,profile=p,status=200)=>request(path,{action,profile,id:agent?.id,revision:agent?.revision},status,'PUT').then(r=>r.agent);
  assert.equal((await request(path)).agents.length,0);
  const form=new FormData();
  form.append("file",new Blob(["Item,Price\nWhitening,4200\nCleaning,1200"]),"prices.csv");
  const upload=await fetch(base+"knowledge",{method:"POST",headers:{cookie,"x-knowledge-import":"1"},body:form});
  const csv=await upload.json();
  assert.ok(csv.body?.includes("Whitening"),csv.error||"No sheet");
  const source=await request("knowledge",{action:"save",kind:"csv",body:csv.body,title:"Services"});
  const faq=await request("knowledge",{action:"save",kind:"faq",title:"Are you open Sunday?",body:"We open at 10 AM."});
  const scoped=async (ids,question)=> (await request("knowledge",{action:"search",ids,question})).matches;
  assert.match((await scoped([source.id],"whitening cost"))[0].content,/4200/);
  assert.equal((await scoped([source.id],"Sunday")).length,0);
  assert.match((await scoped(undefined,"Sunday"))[0].content,/10 AM/);
  await request("knowledge",{action:"save",kind:"faq",id:faq.id,revision:1,title:"Sunday hours",body:"We open at noon."});
  assert.match((await scoped([faq.id],"Sunday"))[0].content,/noon/);
  await request("knowledge",{action:"web",url:"https://127.0.0.1/"},400);
  assert.equal((await fetch(base+"knowledge/voice",{method:"POST"})).status,403);
  const voiceLookup=async(expires)=>{
    const data=Buffer.from(JSON.stringify({orgId:workspace.orgId,userId:signIn.session.userId,ids:[faq.id],expires})).toString("base64url");
    const sig=createHmac("sha256",process.env.LIVEKIT_API_SECRET).update("knowledge-v1:"+data).digest("base64url");
    return fetch(base+"knowledge/voice",{method:"POST",redirect:"error",headers:{
      authorization:"Bearer "+data+"."+sig,"content-type":"application/json",
    },body:JSON.stringify({question:"Sunday"})});
  };
  if(process.env.LIVEKIT_API_SECRET) {
    assert.equal((await voiceLookup(Date.now()-5000)).status,403);
    const voice=await voiceLookup(Date.now()+10000);
    assert.equal(voice.status,200);
    assert.match((await voice.json()).matches[0].content,/noon/);
  }
  const foreign=await db.query("INSERT INTO organizations(name,slug) VALUES('Other',$1) RETURNING id",[slug+"-other"]);
  try{
    const {rows:[other]}=await db.query("INSERT INTO knowledge_sources(org_id,user_id,title,kind,body) VALUES($1,$2,'other','note','unrelated') RETURNING id",[foreign.rows[0].id,signIn.session.userId]);
    await request("knowledge?id="+other.id,undefined,404);
    await save('create',null,{...p,sourceIds:[other.id]},400);
  } finally {await db.query("DELETE FROM organizations WHERE id=$1",[foreign.rows[0].id]);}
  p.sourceIds=[source.id];
  let a=await save('create');
  assert.equal((await request("knowledge")).sources.find(s=>s.id===source.id).uses,1);
  await request("knowledge",{action:"remove",id:source.id,revision:1},409);
  await request("knowledge",{action:"remove",id:faq.id,revision:2});
  console.log("Upload, scoped search, FAQ editing, permissions, assignment and deletion checks passed.");
  const b=await save('create',null,{...p,name:'Other'});
  assert.notEqual(a.id,b.id);
  a=await save('publish',a);
  assert.deepEqual(a.published,p);
  const edit=await save('save',a,{...p,name:'Revised'});
  assert.equal(edit.published.name,'Helper');
  await save('save',a,p,409);
  assert.equal((await request(path)).agents.length,2);
  assert.equal((await save('unpublish',edit,edit.profile)).published,null);
  await save('create',null,{...p,voice:'invalid'},400);
  await save('save',{...edit,id:randomUUID()},p,409);
  console.log('Studio checks passed. Idle worker status:',await request('agents/voice/status'));
} finally {
  await db.query("DELETE FROM organizations WHERE slug=$1 AND id IN (SELECT org_id FROM users WHERE email=$2)",[slug,email]);
  await db.query("DELETE FROM accounts WHERE email=$1",[email]);
  await db.end();
}
