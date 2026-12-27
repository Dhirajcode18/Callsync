import {loadEnvFile} from "node:process";
import {createHash,randomBytes,randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
import {platformRequest} from "./platform-fixture.mjs";
loadEnvFile(".env.local");
const url=new URL(process.env.DATABASE_URL);
assert.equal(url.hostname,"127.0.0.1");
assert.equal(url.pathname,"/business_os");
const db=new pg.Client({connectionString:url.href});
const base="http://127.0.0.1:3000/api/";
const email=randomUUID()+"@example.invalid";
const hash=value=>createHash("sha256").update(value).digest("hex");
const oldSession=randomBytes(32).toString("hex");
const post=data=>platformRequest(base,oldSession,"platform/password-reset",data,true);
const token=randomBytes(32).toString("base64url");
const reset={action:"reset",token,password:randomUUID()};
await db.connect();
try{
  await db.query("INSERT INTO platform_operators VALUES($1,'test-only')",[email]);
  await db.query("INSERT INTO platform_sessions VALUES($1,$2,now()+interval '1 hour')",[hash(oldSession),email]);
  const request={action:"request",email};
  const known=await post(request);
  assert.equal(known.status,202);
  assert.deepEqual(known,await post({...request,email:"other@example.invalid"}));
  assert.equal((await fetch(base+"platform/password-reset",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(request)})).status,404);
  assert.equal((await platformRequest(base,oldSession,"route-access?path=/platform/reset")).status,200);
  await db.query(`INSERT INTO platform_password_resets(email,token_hash,expires_at)
    SELECT email,$2,now()-interval '1 minute' FROM platform_operators WHERE email=$1 FOR UPDATE
    ON CONFLICT(email) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at`,[email,hash(token)]);
  assert.equal((await post(reset)).status,410);
  await db.query("UPDATE platform_password_resets SET expires_at=now()+interval '30 minutes' WHERE email=$1",[email]);
  assert.equal((await post({...reset,password:"short"})).status,400);
  const submissions=await Promise.all([post(reset),post(reset)]);
  assert.deepEqual(submissions.map(r=>r.status).sort(),[200,410]);
  assert.equal((await db.query("SELECT 1 FROM platform_sessions WHERE email=$1",[email])).rowCount,0);
  await platformRequest(base,"","platform",{action:"login",email,password:reset.password});
  assert.equal((await db.query("SELECT 1 FROM platform_sessions WHERE email=$1",[email])).rowCount,1);
  console.log("Passed platform recovery, host isolation, expiry, password length, one-time use, session revocation and new login.");
}finally{
  await db.query("DELETE FROM platform_operators WHERE email=$1",[email]);
  await db.end();
}
