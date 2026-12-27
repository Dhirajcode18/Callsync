import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { configured, pool } from "@/lib/db/pool";
import { cookieName, digest } from "@/lib/db/identity";
import { localTestEnabled } from "@/lib/auth/local-test";
import { checkPassword, hashPassword } from "@/lib/auth/password";
import { platformHost } from "@/lib/auth/platform-host";

const schema = z.object({
  action:z.literal("login"),
  email:z.string().trim().email().max(254).toLowerCase(),
  password:z.string().min(1).max(256),
  rememberMe:z.boolean().optional(),
  role:z.enum(["admin","agent","client"]).optional(),
  organization:z.string().min(1).max(100).optional(),
});
const fail = (error:string,status:number) => NextResponse.json({error},{status});
const signupSchema = z.strictObject({
  action:z.literal("signup"),
  fullName:z.string().trim().min(2).max(100),
  companyName:z.string().trim().min(2).max(100),
  slug:z.string().trim().min(2).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  email:z.string().trim().email().max(254).toLowerCase(),
  password:z.string().min(12).max(256),
});

async function signup(req:Request, body:unknown) {
  const origin=req.headers.get("origin");
  if (req.headers.get("sec-fetch-site")==="cross-site" || (origin && URL.parse(origin)?.host!==req.headers.get("host")))
    return fail("Open the sign-up page on the workspace site.",403);
  const parsed=signupSchema.safeParse(body);
  if (!parsed.success) return fail("Check your name, organization, workspace URL, email and password.",400);
  const {email,fullName,companyName,slug,password}=parsed.data;
  const token=randomBytes(32).toString("hex");
  const maxAge=1209600;
  try {
    // One statement keeps the organization, its first workspace Admin and session atomic.
    const {rows:[account]}=await pool().query(`
      WITH org AS (
        INSERT INTO organizations(name,slug,voice_enabled,paid_chat_enabled,settings)
        VALUES($1,$2,false,false,'{"onboarding_pending":true}') RETURNING id
      ), account AS (
        INSERT INTO accounts(email,password_hash) VALUES($3,$4) RETURNING id,email
      ), owner AS (
        INSERT INTO users(id,org_id,email,full_name,role)
        SELECT account.id,org.id,account.email,$5,'super_admin' FROM account CROSS JOIN org RETURNING id
      ), stages AS (
        INSERT INTO lead_stages(org_id,name,sort_order,is_closed_won,status_type)
        SELECT org.id,s.name,s.position,s.won,s.status FROM org CROSS JOIN
          (VALUES ('New',1,false,'open'),('Qualified',2,false,'open'),('Won',3,true,'won')) s(name,position,won,status)
      )
      INSERT INTO account_sessions(token_hash,account_id,expires_at)
      SELECT $6,id,now()+$7 * interval '1 second' FROM owner RETURNING account_id
    `,[companyName,slug,email,await hashPassword(password),fullName,digest(token),maxAge]);
    const response=NextResponse.json({session:{userId:account.account_id,email,fullName,companyName,
      role:"super_admin",mode:"postgres"}},{status:201});
    response.cookies.set(cookieName,token,{httpOnly:true,sameSite:"lax",path:"/",secure:process.env.NODE_ENV==="production",maxAge});
    return response;
  } catch(error) {
    if ((error as {code?:string}).code==="23505")
      return fail("That email or workspace URL is already in use. Sign in or choose another.",409);
    return fail("Could not create your organization. Please try again.",503);
  }
}

export async function POST(req:Request) {
  if (platformHost(req.headers.get("host"))) return fail("Use the platform sign-in.",403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("Expected JSON",415);
  const body = await req.json().catch(()=>null);
  if (body?.action==="signup") return signup(req,body);
  if (!configured()) return NextResponse.json({demo:true});
  const test = body?.action === "voice-test";
  if (test && (!localTestEnabled(req.headers.get("host")) || req.headers.get("origin") !== "http://" + req.headers.get("host"))) {
    return fail("Local test access unavailable",403);
  }
  const input = schema.safeParse(test ? {
    action:"login", email:"voice-test@example.invalid", password:process.env.LOCAL_TEST_PASSWORD
  } : body);
  if (!input.success) return fail("Check email and password",400);
  const {email,password,rememberMe,role:requested,organization}=input.data;
  try {
    const db=pool();
    const {rows:[user]}=await db.query(`SELECT a.id,a.password_hash,COALESCE(u.full_name,c.full_name) full_name,
      u.role,u.is_active,o.name,o.slug,p.contact_id,p.access_enabled AS client_enabled,o.access_enabled AS organization_enabled
      FROM accounts a LEFT JOIN users u ON u.id=a.id LEFT JOIN client_portal_accounts p ON p.account_id=a.id
      LEFT JOIN contacts c ON c.id=p.contact_id AND c.org_id=p.org_id
      LEFT JOIN organizations o ON o.id=COALESCE(u.org_id,p.org_id) WHERE a.email=$1`,[email]);
    if(!await checkPassword(password,user?.password_hash) || user.is_active===false)
      return fail("Invalid email or password",401);
    const isClient=Boolean(user.contact_id);
    if(!user.role && !isClient) return fail("Your workspace administrator needs to grant access.",403);
    if(test && (user.slug !== "local-voice-test" || user.role !== "agent")) return fail("Test workspace unavailable",403);
    if(requested==="client" && (!isClient || organization!==user.slug))
      return fail("This client login does not match the organization.",403);
    if(user.organization_enabled===false || user.client_enabled===false)return fail("This login is suspended. Contact your administrator.",403);
    const workspaceRole = user.role === "agent" ? "agent" : "admin";
    if (isClient ? requested !== "client" : requested && requested !== workspaceRole)
      return fail("This account cannot sign in with the selected role.",403);
    const token=randomBytes(32).toString("hex");
    const maxAge=test ? 90*86400 : rememberMe===false ? 28800 : 1209600;
    const session = await db.query(`
      INSERT INTO account_sessions(token_hash,account_id,expires_at)
      SELECT $1,id,now()+$3 * interval '1 second' FROM accounts
      WHERE id=$2 AND password_hash=$4 FOR UPDATE
    `, [digest(token),user.id,maxAge,user.password_hash]);
    if (!session.rowCount) return fail("Sign in again with your current password.",401);
    const response=NextResponse.json({portal:isClient,session:{
      userId:user.id,email,fullName:user.full_name || email.split("@")[0],
      companyName:user.name || "My Workspace",role:user.role || "super_admin",mode:"postgres"
    }});
    response.cookies.set(cookieName,token,{httpOnly:true,sameSite:"lax",path:"/",secure:process.env.NODE_ENV==="production",maxAge});
    return response;
  } catch { return fail("Database unavailable",503); }
}
export async function DELETE(){
  const jar=await cookies();
  const token=jar.get(cookieName)?.value;
  if(token && configured()) await pool().query("DELETE FROM account_sessions WHERE token_hash=$1",[digest(token)]);
  jar.delete(cookieName);
  return NextResponse.json({ok:true});
}

export async function GET(req: Request){
  await cookies();
  return NextResponse.json({demo:!configured(),voiceTest:configured() && localTestEnabled(req.headers.get("host"))});
}
