import {z} from "zod";
import {AuthError,requireRole} from "@/lib/auth/session";
import {hashPassword} from "@/lib/auth/password";
import {pool} from "@/lib/db/pool";
import {listWorkspaceInvitations} from "@/lib/workspace-invitations";

const credentials={email:z.email().max(254),password:z.string().min(12).max(256)};
const input=z.discriminatedUnion("role",[
  z.object({...credentials,role:z.literal("agent"),name:z.string().trim().min(1).max(100)}),
  z.object({...credentials,role:z.literal("client"),contactId:z.uuid()}),
]);
const fail=(error:string,status:number)=>Response.json({error},{status});
export async function PATCH(request:Request){
  try{
    const session=await requireRole(["super_admin"]);
    if(session.mode!=="postgres" || request.headers.get("sec-fetch-site")==="cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json"))return fail("Invalid request",403);
    const body=await request.json().catch(()=>null);
    if(body?.action==="assign-manager"){
      const input=z.object({agentId:z.uuid(),managerId:z.uuid().nullable()}).safeParse(body);
      if(!input.success)return fail("Choose a valid agent and manager.",400);
      const result=await pool().query(`UPDATE users a SET manager_id=$3
        WHERE a.org_id=$1 AND a.id=$2 AND a.role='agent'
          AND ($3::uuid IS NULL OR EXISTS (SELECT 1 FROM users m
            WHERE m.id=$3 AND m.org_id=a.org_id AND m.role='manager' AND m.is_active))`,
        [session.orgId,input.data.agentId,input.data.managerId]);
      return result.rowCount ? Response.json({ok:true}) : fail("Agent or manager unavailable.",404);
    }
    const parsed=z.object({accountId:z.uuid(),enabled:z.boolean()}).safeParse(body);
    if(!parsed.success)return fail("Choose a client login and an access state.",400);
    const {accountId,enabled}=parsed.data;
    const {rows:[result]}=await pool().query(`WITH updated AS (
        UPDATE client_portal_accounts SET access_enabled=$3 WHERE org_id=$1 AND account_id=$2 RETURNING account_id
      ), ended AS (
        DELETE FROM account_sessions s USING updated u WHERE s.account_id=u.account_id AND NOT $3::boolean
      ) SELECT account_id FROM updated`,[session.orgId,accountId,enabled]);
    return result?Response.json({ok:true}):fail("Client login unavailable.",404);
  }catch(error){
    return error instanceof AuthError?fail(error.message,error.status):fail("Could not change access.",503);
  }
}
export async function POST(request:Request){
  try {
    const session=await requireRole(["super_admin"]);
    if(session.mode!=="postgres" || request.headers.get("sec-fetch-site")==="cross-site" ||
       !request.headers.get("content-type")?.startsWith("application/json"))return fail("Invalid request",403);
    const parsed=input.safeParse(await request.json().catch(()=>null));
    if(!parsed.success)return fail("Enter a valid email and password of at least 12 characters. Select a contact for a client login.",400);
    const data=parsed.data;
    const email=data.email.toLowerCase();
    const passwordHash=await hashPassword(data.password);
    const db=await pool().connect();
    try{
      await db.query("BEGIN");
      const {rows:[account]}=await db.query("INSERT INTO accounts(email,password_hash) VALUES($1,$2) RETURNING id",[email,passwordHash]);
      if(data.role==="client"){
        const linked=await db.query("UPDATE contacts SET is_customer=true WHERE id=$1 AND org_id=$2",[data.contactId,session.orgId]);
        if(!linked.rowCount){
          await db.query("ROLLBACK");
          return fail("Choose a contact in your organization.",404);
        }
        await db.query("INSERT INTO client_portal_accounts(account_id,org_id,contact_id) VALUES($1,$2,$3)",[account.id,session.orgId,data.contactId]);
      }else{
        await db.query("INSERT INTO users(id,org_id,full_name,email,role) VALUES($1,$2,$3,$4,'agent')",[account.id,session.orgId,data.name,email]);
      }
      await db.query("COMMIT");
      return Response.json({ok:true});
    }catch(error){
      await db.query("ROLLBACK");
      if((error as {code?:string}).code==="23505")return fail("That email or contact already has a login.",409);
      throw error;
    }finally{db.release();}
  }catch(error){
    return error instanceof AuthError?fail(error.message,error.status):fail("Could not create the login.",503);
  }
}


export async function GET(){
  const headers={"Cache-Control":"private, no-store"};
  try{
    const session=await requireRole(["super_admin"]);
    if(session.mode!=="postgres")return Response.json(null,{status:404,headers});
    const [contacts,people,organization,invitations]=await Promise.all([
      pool().query<{id:string;full_name:string}>(`SELECT c.id,c.full_name FROM contacts c WHERE c.org_id=$1
        AND NOT EXISTS(SELECT 1 FROM client_portal_accounts p WHERE p.org_id=c.org_id AND p.contact_id=c.id)
        ORDER BY c.full_name`,[session.orgId]),
      pool().query(`SELECT full_name,email,role,id AS account_id,is_active AS enabled,manager_id FROM users WHERE org_id=$1 UNION ALL
        SELECT c.full_name,a.email,'client',a.id,p.access_enabled,NULL::uuid FROM client_portal_accounts p JOIN contacts c ON c.id=p.contact_id AND c.org_id=p.org_id
        JOIN accounts a ON a.id=p.account_id WHERE p.org_id=$1 ORDER BY full_name`,[session.orgId]),
      pool().query<{slug:string}>("SELECT slug FROM organizations WHERE id=$1",[session.orgId]),
      listWorkspaceInvitations(session.orgId),
    ]);
    const slug=organization.rows[0]?.slug;
    if(!slug)return Response.json(null,{status:404,headers});
    return Response.json({contacts:contacts.rows,people:people.rows,slug,invitations},{headers});
  }catch(error){
    const status=error instanceof AuthError?404:503;
    return Response.json(null,{status,headers});
  }
}
