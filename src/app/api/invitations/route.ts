import {z} from "zod";
import {randomBytes} from "node:crypto";
import {NextResponse} from "next/server";
import {AuthError,requireRole} from "@/lib/auth/session";
import {platformOperator} from "@/lib/auth/platform";
import {platformHost} from "@/lib/auth/platform-host";
import {hashPassword} from "@/lib/auth/password";
import {cookieName,digest} from "@/lib/db/identity";
import {pool} from "@/lib/db/pool";
import {createInvitation,deliverAndRecordInvitations,invitationRoleNames,type InvitationData,type InvitationRole} from "@/lib/workspace-invitations";

const email=z.string().trim().max(254).email().toLowerCase();
const input=z.discriminatedUnion("action",[
  z.object({action:z.literal("invite-admin"),orgId:z.uuid(),email}),
  z.object({action:z.literal("invite"),email,role:z.enum(["super_admin","manager","agent","client"]),contactId:z.uuid().optional()}),
  z.object({action:z.literal("replace"),invitationId:z.uuid(),orgId:z.uuid().optional()}),
  z.object({action:z.literal("accept"),token:z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    name:z.string().trim().min(1).max(100),password:z.string().min(12).max(256)}),
]);
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
class InvitationError extends Error {
  constructor(message:string,readonly status:number){super(message);}
}

export async function POST(request:Request){
  try{
    const host=request.headers.get("host");
    const origin=request.headers.get("origin");
    if(!request.headers.get("content-type")?.startsWith("application/json") ||
        request.headers.get("sec-fetch-site")==="cross-site" || (origin && new URL(origin).host!==host))
      return json({error:"Invalid request."},403);
    const parsed=input.safeParse(await request.json().catch(()=>null));
    if(!parsed.success)return json({error:"Check your invitation details and try again."},400);
    const data=parsed.data;
    const platform=data.action==="invite-admin" ||
      (data.action==="replace" && platformHost(host));
    const operator=platform ? await platformOperator() : null;
    if(platform && !operator)return json({error:"Platform sign-in required."},403);
    if(!platform && platformHost(host))return json({error:"Open the workspace domain."},403);
    const owner=data.action==="invite" || (data.action==="replace" && !platform)
      ? await requireRole(["super_admin"]) : null;
    if(owner && owner.mode!=="postgres")return json({error:"Sign in to your workspace."},403);
    const passwordHash=data.action==="accept"?await hashPassword(data.password):null;
    const db=await pool().connect();
    let created:{token:string;organization:string;invite:InvitationData}|null=null;
    try{
      await db.query("BEGIN");
      if(data.action==="accept"){
        const hash=digest(data.token);
        const {rows:[target]}=await db.query("SELECT org_id FROM workspace_invitations WHERE token_hash=$1",[hash]);
        if(target)await db.query("SELECT id FROM organizations WHERE id=$1 FOR UPDATE",[target.org_id]);
        const {rows:[invite]}=await db.query(`SELECT i.email,i.role,i.org_id,i.contact_id,o.slug,o.name FROM workspace_invitations i
          JOIN organizations o ON o.id=i.org_id AND o.access_enabled
          WHERE i.token_hash=$1 AND i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>now() FOR UPDATE OF i`,[hash]);
        if(!invite)throw new InvitationError("This invitation has expired or is no longer available.",410);
        const {rows:[legacy]}=await db.query<{id:string}>("SELECT id FROM accounts WHERE email=$1 FOR UPDATE",[invite.email]);
        let accountId: string;
        if (legacy) {
          accountId = legacy.id;
          const assigned = await db.query(`
            SELECT id FROM users WHERE id=$1 UNION ALL
            SELECT account_id FROM client_portal_accounts WHERE account_id=$1
          `, [legacy.id]);
          if (assigned.rowCount) throw new InvitationError("That email already has an account.",409);
          await db.query("UPDATE accounts SET password_hash=$2 WHERE id=$1",[legacy.id,passwordHash]);
          await db.query("DELETE FROM account_sessions WHERE account_id=$1",[legacy.id]);
          await db.query("DELETE FROM account_password_resets WHERE account_id=$1",[legacy.id]);
        } else {
          const {rows:[account]}=await db.query<{id:string}>(
            "INSERT INTO accounts(email,password_hash) VALUES($1,$2) RETURNING id",[invite.email,passwordHash]);
          accountId = account.id;
        }
        if(invite.role==="client"){
          await db.query("INSERT INTO client_portal_accounts(account_id,org_id,contact_id) VALUES($1,$2,$3)",[accountId,invite.org_id,invite.contact_id]);
          await db.query("UPDATE contacts SET is_customer=true WHERE org_id=$1 AND id=$2",[invite.org_id,invite.contact_id]);
        }else await db.query("INSERT INTO users(id,org_id,email,full_name,role) VALUES($1,$2,$3,$4,$5)",
          [accountId,invite.org_id,invite.email,data.name,invite.role]);
        await db.query("UPDATE workspace_invitations SET accepted_at=now() WHERE token_hash=$1",[hash]);
        if(invite.role==="manager"){
          const token=randomBytes(32).toString("hex");
          const maxAge=14*86400;
          await db.query(`INSERT INTO account_sessions(token_hash,account_id,expires_at)
            VALUES($1,$2,now()+$3 * interval '1 second')`,[digest(token),accountId,maxAge]);
          const response=NextResponse.json({
            role:invitationRoleNames.manager,
            session:{userId:accountId,email:invite.email,fullName:data.name,companyName:invite.name,
              role:invite.role,mode:"postgres"},
          },{headers:{"Cache-Control":"private, no-store"}});
          response.cookies.set(cookieName,token,{httpOnly:true,sameSite:"lax",path:"/",
            secure:process.env.NODE_ENV==="production",maxAge});
          await db.query("COMMIT");
          return response;
        }
        await db.query("COMMIT");
        return json({loginPath:invite.role==="client"?"/client/"+encodeURIComponent(invite.slug)+"/login":"/login",
          role:invitationRoleNames[invite.role as InvitationRole]});
      }
      const {rows:[org]}=await db.query("SELECT id,name FROM organizations WHERE id=$1 AND access_enabled FOR UPDATE",
          [data.action==="invite-admin" || (data.action==="replace" && platform) ? data.orgId : owner?.orgId]);
      if(!org)throw new InvitationError("Organization unavailable.",403);
      let invite: InvitationData;
      if(data.action==="replace"){
        const {rows:[previous]}=await db.query<InvitationData>(`
          SELECT email,role,contact_id AS "contactId" FROM workspace_invitations
          WHERE id=$1 AND org_id=$2 AND accepted_at IS NULL AND revoked_at IS NULL
            AND (NOT $3::boolean OR role='super_admin')
          FOR UPDATE
        `,[data.invitationId,org.id,platform]);
        if(!previous)throw new InvitationError("That invitation is no longer available for replacement.",404);
        invite=previous;
      }else{
        invite=data.action==="invite"?data:{email:data.email,role:"super_admin"};
      }
      const existing=await db.query(`
        SELECT a.id FROM accounts a WHERE a.email=$1
        AND (EXISTS (SELECT 1 FROM users u WHERE u.id=a.id)
          OR EXISTS (SELECT 1 FROM client_portal_accounts c WHERE c.account_id=a.id))
      `,[invite.email]);
      if(existing.rowCount)throw new InvitationError("That email already has an account.",409);
      if(invite.role==="client"){
        if(!invite.contactId || !(await db.query(`SELECT id FROM contacts WHERE id=$1 AND org_id=$2 AND NOT EXISTS
          (SELECT 1 FROM client_portal_accounts WHERE org_id=$2 AND contact_id=$1)`,[invite.contactId,org.id])).rowCount)
          throw new InvitationError("Choose an available contact in your organization.",400);
      }else if(invite.contactId)throw new InvitationError("Only Client invitations use a contact.",400);
      const token=await createInvitation(db,org.id,invite);
      created={token,organization:org.name,invite};
      await db.query("COMMIT");
    }catch(error){
      await db.query("ROLLBACK");
      throw error;
    }finally{db.release();}
    const {token,organization,invite}=created;
    const [result]=await deliverAndRecordInvitations([{...invite,token}],organization);
    return json({...result,link:result.link ?? (platform ? null : `/invite/${token}`)},201);
  }catch(error){
    if(error instanceof AuthError || error instanceof InvitationError)return json({error:error.message},error.status);
    if((error as {code?:string}).code==="23505")return json({error:"That organization slug or login email is already in use."},409);
    return json({error:"Could not complete the invitation. Try again."},503);
  }
}
