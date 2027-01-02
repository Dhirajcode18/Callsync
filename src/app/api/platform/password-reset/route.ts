import {randomBytes} from "node:crypto";
import {after} from "next/server";
import {z} from "zod";
import {platformHost} from "@/lib/auth/platform-host";
import {hashPassword} from "@/lib/auth/password";
import {digest} from "@/lib/db/identity";
import {pool} from "@/lib/db/pool";
import {resendSettings} from "@/lib/resend-settings";

const input=z.discriminatedUnion("action",[
  z.object({action:z.literal("request"),email:z.string().trim().email().max(254).toLowerCase()}),
  z.object({action:z.literal("reset"),token:z.string().regex(/^[A-Za-z0-9_-]{43}$/),password:z.string().min(12).max(256)}),
]);
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
const invalid=()=>json({error:"This link is invalid, expired or already used. Request a new link."},410);

async function sendLink(email:string,base:string,mail:NonNullable<ReturnType<typeof resendSettings>>) {
  if ((mail.testRecipient && email !== mail.testRecipient) ||
      /@(?:example\.(?:com|org|net)|[^@]+\.invalid)$/i.test(email)) return;
  const token=randomBytes(32).toString("base64url");
  const hash=digest(token);
  const issued=await pool().query(`INSERT INTO platform_password_resets(email,token_hash,expires_at)
    SELECT email,$2,now()+interval '30 minutes' FROM platform_operators WHERE email=$1 FOR UPDATE
    ON CONFLICT(email) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at,requested_at=now()
    WHERE platform_password_resets.requested_at <= now()-interval '1 minute'`,[email,hash]);
  if(!issued.rowCount)return;
  const link=base+"/platform/reset#"+token;
  const result=await fetch("https://api.resend.com/emails",{
    method:"POST",signal:AbortSignal.timeout(10000),
    headers:{Authorization:"Bearer "+mail.apiKey,"Content-Type":"application/json","Idempotency-Key":"platform-reset-"+hash},
    body:JSON.stringify({from:mail.sender,to:[email],subject:"Reset your CallSync Super Admin password",
      text:`Choose a new password for the CallSync platform console. This link works once and expires in 30 minutes.\n\n${link}\n\nIf you didn't request this, ignore this email.`,
      html:`<div style="font:16px/1.6 Arial,sans-serif;color:#172033"><strong>CallSync · Platform console</strong>
        <h2>Reset your Super Admin password</h2><p>This link works once and expires in 30 minutes.</p>
        <a style="display:inline-block;padding:12px 20px;background:#4f46e5;color:white;text-decoration:none;border-radius:8px" href="${link}">Choose a new password</a>
        <p>If you didn't request this change, ignore this email.</p></div>`}),
  });
  if(!result.ok)throw Error("Platform reset delivery failed");
}

export async function POST(request:Request) {
  const host=request.headers.get("host");
  if(!host || !platformHost(host))return json({error:"Not found."},404);
  const base=(process.env.NODE_ENV==="production"?"https://":"http://")+host.toLowerCase();
  if(request.headers.get("origin")!==base || request.headers.get("sec-fetch-site")==="cross-site" ||
    !request.headers.get("content-type")?.startsWith("application/json"))return json({error:"Invalid request."},403);
  const parsed=input.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return json({error:"Check your email or use a valid link and a password of at least 12 characters."},400);
  const data=parsed.data;
  if(data.action==="request"){
    const mail=resendSettings(process.env.NODE_ENV==="development" && !process.env.INVITATION_FROM_EMAIL?.trim());
    if(!mail || !process.env.DATABASE_URL?.trim()){
      console.error("Platform password recovery requires DATABASE_URL, RESEND_API_KEY and INVITATION_FROM_EMAIL.");
      return json({error:"Password recovery is temporarily unavailable. Contact your platform administrator."},503);
    }
    after(async()=>{
      try {await sendLink(data.email,base,mail);}
      catch {console.error("Could not send platform password reset.");}
    });
    return json({message:"If this address has a Super Admin account, you’ll receive a reset link valid for 30 minutes."},202);
  }
  try {
    const hash=digest(data.token);
    const {rows:[candidate]}=await pool().query("SELECT email FROM platform_password_resets WHERE token_hash=$1 AND expires_at>now()",[hash]);
    if(!candidate)return invalid();
    const password=await hashPassword(data.password);
    const db=await pool().connect();
    try {
      await db.query("BEGIN");
      await db.query("SELECT email FROM platform_operators WHERE email=$1 FOR UPDATE",[candidate.email]);
      const consumed=await db.query("DELETE FROM platform_password_resets WHERE email=$1 AND token_hash=$2 AND expires_at>clock_timestamp()",[candidate.email,hash]);
      if(!consumed.rowCount){
        await db.query("ROLLBACK");
        return invalid();
      }
      await db.query("UPDATE platform_operators SET password_hash=$2 WHERE email=$1",[candidate.email,password]);
      await db.query("DELETE FROM platform_sessions WHERE email=$1",[candidate.email]);
      await db.query("COMMIT");
      return json({ok:true});
    } catch(error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {db.release();}
  } catch {return json({error:"Could not update the password. Try again."},503);}
}
