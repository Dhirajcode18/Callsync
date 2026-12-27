import type {AuditEvent,Org,Person} from "@/types/page-data";
import {randomBytes} from "node:crypto";
import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {z} from "zod";
import {platformHost} from "@/lib/auth/platform-host";
import {platformCookie,platformOperator} from "@/lib/auth/platform";
import {checkPassword,hashPassword} from "@/lib/auth/password";
import {digest} from "@/lib/db/identity";
import {pool} from "@/lib/db/pool";
import {listWorkspaceInvitations} from "@/lib/workspace-invitations";

const fail=(error:string,status:number)=>NextResponse.json({error},{status});
export async function POST(request:Request){
  const host=request.headers.get("host");
  if(!host || !platformHost(host))return fail("Not found",404);
  const base=(process.env.NODE_ENV==="production"?"https://":"http://")+host.toLowerCase();
  const origin=request.headers.get("origin");
  if(request.headers.get("sec-fetch-site")==="cross-site" || (origin && origin!==base))
    return fail("Invalid request",403);
  const data=await request.formData().catch(()=>null);
  if(!data)return fail("Invalid request",400);
  const action=data.get("action");
  if(action==="logout"){
    const jar=await cookies();
    const token=jar.get(platformCookie)?.value;
    if(token)await pool().query("DELETE FROM platform_sessions WHERE token_hash=$1",[digest(token)]);
    jar.delete(platformCookie);
    return NextResponse.redirect(new URL("/platform/login",base),303);
  }
  if(action==="login"){
    const login=z.object({email:z.email().max(254),password:z.string().min(1).max(256)}).safeParse(Object.fromEntries(data));
    if(!login.success)return NextResponse.redirect(new URL("/platform/login?error=1",base),303);
    const {email,password}=login.data;
    const {rows:[operator]}=await pool().query("SELECT email,password_hash FROM platform_operators WHERE email=$1",[email.toLowerCase()]);
    if(!await checkPassword(password,operator?.password_hash))return NextResponse.redirect(new URL("/platform/login?error=1",base),303);
    const token=randomBytes(32).toString("hex");
    const session=await pool().query(`INSERT INTO platform_sessions(token_hash,email,expires_at)
      SELECT $1,email,now()+interval '8 hours' FROM platform_operators
      WHERE email=$2 AND password_hash=$3 FOR UPDATE`,[digest(token),operator.email,operator.password_hash]);
    if(!session.rowCount)return NextResponse.redirect(new URL("/platform/login?error=1",base),303);
    const response=NextResponse.redirect(new URL("/platform",base),303);
    response.cookies.set(platformCookie,token,{httpOnly:true,sameSite:"strict",path:"/",secure:process.env.NODE_ENV==="production",maxAge:28800});
    return response;
  }
  const operator=await platformOperator();
  if(!operator) return fail("Platform sign-in required",401);
  const org=data.get("org");
  if(!z.uuid().safeParse(org).success)return fail("Invalid organization",400);
  if(action==="create-admin"){
    const parsed=z.object({name:z.string().trim().min(1).max(100),email:z.email().max(254),
      password:z.string().min(12).max(256)}).safeParse(Object.fromEntries(data));
    if(!parsed.success)return fail("Enter a name, valid email, and password of at least 12 characters.",400);
    const {name,email,password}=parsed.data;
    const login=email.toLowerCase();
    const hash=await hashPassword(password);
    try{
      const result=await pool().query(`WITH active_org AS (
          SELECT id FROM organizations WHERE id=$1 AND access_enabled FOR UPDATE
        ), new_account AS (
          INSERT INTO accounts(email,password_hash)
          SELECT $2,$3 FROM active_org RETURNING id,email
        ), admin AS (
          INSERT INTO users(id,org_id,full_name,email,role)
          SELECT id,$1,$4,email,'super_admin' FROM new_account RETURNING org_id,email
        )
        INSERT INTO platform_access_events(operator_email,org_id,target_label,action)
        SELECT $5,org_id,email,'Organization Admin login created' FROM admin`,[org,login,hash,name,operator]);
      return result.rowCount?NextResponse.json({ok:true},{status:201}):fail("Choose an active organization.",409);
    }catch(error){
      return (error as {code?:string}).code==="23505"?fail("That email already has a login.",409):fail("Could not create this admin login.",503);
    }
  }
  const target=data.get("target");
  const enabled=data.get("enabled")==="true";
  const tab=action==="services"?"services":action==="organization"?"organizations":action==="staff"?"accounts":null;
  if(!tab || (action==="staff" && !z.uuid().safeParse(target).success))return fail("Invalid access change",400);
  if(action!=="services" && !["true","false"].includes(String(data.get("enabled"))))return fail("Choose an access state",400);
  const db=await pool().connect();
  try{
    await db.query("BEGIN");
    const {rows:[organization]}=await db.query("SELECT name FROM organizations WHERE id=$1 FOR UPDATE",[org]);
    let label=organization?.name;
    let description="";
    if(label && action==="services"){
      await db.query("UPDATE organizations SET voice_enabled=$2,paid_chat_enabled=$3 WHERE id=$1",[org,data.has("voice"),data.has("paidChat")]);
      description=`Browser voice ${data.has("voice")?"enabled":"disabled"} · Sarvam chat ${data.has("paidChat")?"enabled":"disabled"}`;
    }else if(label && action==="organization"){
      await db.query("UPDATE organizations SET access_enabled=$2 WHERE id=$1",[org,enabled]);
      if(!enabled)await db.query(`DELETE FROM account_sessions WHERE account_id IN (
        SELECT id FROM users WHERE org_id=$1 UNION SELECT account_id FROM client_portal_accounts WHERE org_id=$1
      )`,[org]);
      description=enabled?"Organization access restored":"Organization access suspended";
    }else if(label){
      const {rows:[updated]}=await db.query("UPDATE users SET is_active=$3 WHERE org_id=$1 AND id=$2 RETURNING email",[org,target,enabled]);
      label=updated?.email;
      if(updated && !enabled)await db.query("DELETE FROM account_sessions WHERE account_id=$1",[target]);
      description=enabled?"Login access restored":"Login access revoked";
    }
    if(!label){await db.query("ROLLBACK");return fail("Access target unavailable",404);}
    await db.query("INSERT INTO platform_access_events(operator_email,org_id,target_label,action) VALUES($1,$2,$3,$4)",
      [operator,org,label,description]);
    await db.query("COMMIT");
    const next=new URL("/platform",base);
    next.searchParams.set("tab",tab);
    next.searchParams.set("org",String(org));
    next.searchParams.set("updated","1");
    if(action==="staff"){
      next.searchParams.set("account",String(target));
      next.hash="account-"+String(target);
    }
    return NextResponse.redirect(next,303);
  }catch{
    await db.query("ROLLBACK");
    return fail("Could not save this access change",503);
  }finally{db.release();}
}


export async function GET(request:Request){
  if(!platformHost(request.headers.get("host")))return privateJson(null,404);
  const operator=await platformOperator();
  const params=new URL(request.url).searchParams;
  if(params.get("screen")==="login")return privateJson({signedIn:Boolean(operator)});
  if(!operator)return privateJson(null,401);
  const tab=params.get("tab");
  const db=pool();
  const {rows:organizations}=await db.query<Org>(`
    SELECT o.id,o.name,o.slug,o.wallet_balance,o.access_enabled,o.voice_enabled,o.paid_chat_enabled,
      coalesce(u.staff,0)::int staff,coalesce(c.clients,0)::int clients,
      coalesce(h.sessions,0)::int sessions,coalesce(h.seconds,0)::float8 seconds,h.sarvam,h.livekit
    FROM organizations o
    LEFT JOIN (SELECT org_id,count(*) staff FROM users GROUP BY org_id) u ON u.org_id=o.id
    LEFT JOIN (SELECT org_id,count(*) clients FROM contacts WHERE is_customer GROUP BY org_id) c ON c.org_id=o.id
    LEFT JOIN (SELECT org_id,count(*) sessions,sum(seconds) FILTER (WHERE channel='voice') seconds,
      sum(sarvam) sarvam,sum(livekit) livekit FROM agent_history GROUP BY org_id) h ON h.org_id=o.id
    ORDER BY o.name,o.id`);
  const org=organizations.find(item=>item.id===params.get("org"));
  const query=(params.get("q")||"").trim().slice(0,100);
  const filterOrg=org?.id??null;
  const account=z.uuid().safeParse(params.get("account"));
  const selectedAccount=account.success?account.data:null;
  const people=tab==="accounts" ? (await db.query<Person>(`SELECT u.id,u.id account_id,u.org_id,o.name organization,
    u.full_name,u.email,u.role,u.is_active enabled FROM users u JOIN organizations o ON o.id=u.org_id
    WHERE ($1::uuid IS NULL OR u.org_id=$1) AND ($2='' OR u.full_name ILIKE '%'||$2||'%' OR u.email ILIKE '%'||$2||'%' OR o.name ILIKE '%'||$2||'%')
    ORDER BY (u.id IS NOT DISTINCT FROM $3::uuid) DESC,o.name,u.full_name LIMIT 250`,[filterOrg,query,selectedAccount])).rows : [];
  const audit=tab==="audit-log" ? (await db.query<AuditEvent>(`SELECT e.id,e.operator_email,o.name,e.target_label,e.action,e.created_at
    FROM platform_access_events e JOIN organizations o ON o.id=e.org_id WHERE ($1::uuid IS NULL OR e.org_id=$1)
    ORDER BY e.created_at DESC,e.id DESC LIMIT 100`,[filterOrg])).rows : [];
  const invitations=tab==="invitations" && org?.access_enabled ? await listWorkspaceInvitations(org.id,true) : [];
  return privateJson({operator,organizations,people,audit,invitations});
}

function privateJson(data:unknown,status=200){
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
}
