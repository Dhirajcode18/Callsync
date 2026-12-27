import {z} from "zod";
import type {PoolClient} from "pg";
import {verifySession,AuthError,type VerifiedSession} from "@/lib/auth/session";
import {pool} from "@/lib/db/pool";
import {teamIds} from "@/lib/auth/manager-team";
import {customer,localTime} from "@/lib/agent-actions";

const input=z.discriminatedUnion("action",[
  z.object({action:z.literal("slots"),provider:z.string().trim().min(2).max(80),
    start:z.string(),count:z.number().int().min(1).max(16)}),
  z.object({action:z.literal("remove"),slot:z.uuid()}),
  z.object({action:z.literal("cancel"),appointment:z.uuid(),confirm:z.literal(true)}),
  z.object({action:z.literal("commit"),confirm:z.literal(true),requestId:z.uuid(),
    agent:z.object({id:z.uuid(),revision:z.number().int().positive(),published:z.boolean()}),
    kind:z.enum(["book","lead","followup","handoff"]),customer,slot:z.uuid().optional(),historyId:z.uuid().optional(),
    due:z.string().optional(),updateContact:z.boolean().default(false)}),
]);
type Commit=Extract<z.infer<typeof input>,{action:"commit"}>;
class ActionError extends Error{}
const fail=(error:string,status=400)=>Response.json({error},{status});
function handle(error:unknown){
  if(error instanceof AuthError)return fail(error.message,error.status);
  if(error instanceof ActionError)return fail(error.message,409);
  if((error as {code?:string})?.code==="23505")return fail("This time is already taken. Refresh and choose another slot.",409);
  return fail("Could not complete the action. Check the calendar and retry.",503);
}
async function session(){
  const user=await verifySession();
  if(user.mode!=="postgres")throw new AuthError("Sign in to use CRM actions.",403);
  return user;
}
export async function GET(){
  try{
    const user=await session();
    const {orgId,userId,role}=user;
    const team=role==="manager" ? await teamIds(user) : null;
    const slots=await pool().query(`SELECT s.id,s.provider,s.starts_at,b.id appointment_id,c.full_name,c.phone,a.notes,
      ($3 OR s.created_by=$2) AS can_manage, ($3 OR s.created_by=$2 OR a.performed_by=$2) AS can_cancel
      FROM appointment_slots s LEFT JOIN appointments b ON b.slot_id=s.id AND b.cancelled_at IS NULL AND b.org_id=s.org_id
      LEFT JOIN agent_actions a ON a.id=b.action_id AND a.org_id=s.org_id
      LEFT JOIN contacts c ON c.id=a.contact_id AND c.org_id=s.org_id
      WHERE s.org_id=$1 AND s.closed_at IS NULL AND s.starts_at>now()
        AND ($4::uuid[] IS NULL OR (s.created_by=ANY($4) AND (b.id IS NULL OR a.performed_by=ANY($4))))
      ORDER BY s.starts_at,s.provider`,[orgId,userId,role!=="agent",team]);
    const recent=await pool().query(`SELECT a.id,a.agent_name,a.kind,a.notes,a.created_at,c.full_name,b.cancelled_at,t.due_at
      FROM agent_actions a JOIN contacts c ON c.id=a.contact_id AND c.org_id=a.org_id
      LEFT JOIN appointments b ON b.action_id=a.id LEFT JOIN tasks t ON t.id=a.task_id
      WHERE a.org_id=$1 AND ($2::uuid[] IS NULL OR a.performed_by=ANY($2))
      ORDER BY a.created_at DESC LIMIT 40`,[orgId,team]);
    return Response.json({slots:slots.rows,activity:recent.rows},{headers:{"Cache-Control":"no-store"}});
  }catch(error){return handle(error);}
}

async function commit(db:PoolClient,user:VerifiedSession,data:Commit){
  const {orgId,userId}=user;
  const {kind,agent,customer:person,requestId}=data;
  const receipt=async()=> (await db.query(`SELECT a.id,a.lead_id,a.ticket_id,a.task_id,b.id appointment_id,
    c.full_name,s.provider,s.starts_at,b.cancelled_at FROM agent_actions a JOIN contacts c ON c.id=a.contact_id
    LEFT JOIN appointments b ON b.action_id=a.id LEFT JOIN appointment_slots s ON s.id=b.slot_id
    WHERE a.org_id=$1 AND a.performed_by=$2 AND a.request_id=$3`,[orgId,userId,requestId])).rows[0];
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[orgId+requestId]);
  const replay=await receipt();
  if(replay)return replay;
  const {rows:[saved]}=await db.query(`SELECT CASE WHEN $4 THEN published ELSE profile END AS profile
    FROM voice_drafts WHERE org_id=$1 AND user_id=$2 AND id=$3 AND revision=$5 FOR SHARE`,
    [orgId,userId,agent.id,agent.published,agent.revision]);
  if(!saved?.profile)throw new ActionError("This agent has changed or is unavailable. Reopen it and try again.");
  if(kind==="book"){
    const slot=await db.query("SELECT id FROM appointment_slots WHERE org_id=$1 AND id=$2 AND closed_at IS NULL AND starts_at>clock_timestamp() FOR UPDATE",[orgId,data.slot]);
    if(!slot.rowCount || (await db.query("SELECT 1 FROM appointments WHERE slot_id=$1 AND cancelled_at IS NULL",[data.slot])).rowCount)
      throw new ActionError("This slot is no longer available. Refresh the times and choose another.");
  }
  const {rows:[contact]}=await db.query(`INSERT INTO contacts(org_id,full_name,phone,email,owner_id)
    VALUES ($1,$2,$3,NULLIF($4,''),$5)
    ON CONFLICT(org_id,phone) DO UPDATE SET
      full_name=CASE WHEN $6 THEN excluded.full_name ELSE contacts.full_name END,
      email=CASE WHEN $6 THEN coalesce(excluded.email,contacts.email) ELSE coalesce(contacts.email,excluded.email) END
    RETURNING id`,[orgId,person.name,person.phone,person.email,userId,data.updateContact]);
  let lead=(await db.query(`SELECT id FROM leads WHERE org_id=$1 AND contact_id=$2 AND status='open'
    ORDER BY updated_at DESC LIMIT 1 FOR UPDATE`,[orgId,contact.id])).rows[0];
  if(!lead){
    lead=(await db.query(`INSERT INTO leads(org_id,contact_id,stage_id,assigned_to,source)
      VALUES($1,$2,(SELECT id FROM lead_stages WHERE org_id=$1 AND NOT is_closed_won ORDER BY sort_order LIMIT 1),$3,'agent_studio')
      RETURNING id`,[orgId,contact.id,userId])).rows[0];
  }else await db.query("UPDATE leads SET updated_at=now() WHERE id=$1 AND org_id=$2",[lead.id,orgId]);
  let task=null,ticket=null;
  if(kind==="followup"){
    const due=localTime(data.due??"");
    if(!due || due<=Date.now())throw new ActionError("Choose a future follow-up time in IST.");
    task=(await db.query(`INSERT INTO tasks(org_id,contact_id,lead_id,assigned_to,title,due_at)
      VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,[orgId,contact.id,lead.id,userId,person.notes,new Date(due)])).rows[0].id;
  }
  if(kind==="handoff"){
    ticket=(await db.query(`INSERT INTO tickets(org_id,contact_id,subject,issue_type,priority)
      VALUES($1,$2,$3,'agent_handoff','high') RETURNING id`,[orgId,contact.id,person.notes])).rows[0].id;
  }
  if(data.historyId && !(await db.query("SELECT id FROM agent_history WHERE org_id=$1 AND user_id=$2 AND agent_id=$3 AND id=$4 FOR SHARE",
    [orgId,userId,agent.id,data.historyId])).rowCount)throw new ActionError("The saved conversation is unavailable. Reopen the agent.");
  const {rows:[action]}=await db.query(`INSERT INTO agent_actions
    (org_id,performed_by,request_id,agent_id,agent_name,kind,contact_id,lead_id,notes,task_id,ticket_id,history_id)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [orgId,userId,requestId,agent.id,saved.profile.name,kind,contact.id,lead.id,person.notes,task,ticket,data.historyId??null]);
  if(kind==="book")await db.query("INSERT INTO appointments(org_id,action_id,slot_id) VALUES($1,$2,$3)",[orgId,action.id,data.slot]);
  return receipt();
}

export async function POST(req:Request){
  if(!req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("sec-fetch-site")==="cross-site")return fail("Invalid request.",403);
  try{
    const user=await session();
    const parsed=input.safeParse(await req.json().catch(()=>null));
    if(!parsed.success)return fail("Check the required details and confirm your action.");
    const data=parsed.data;
    const owner=[user.orgId,user.userId];
    const manager=user.role!=="agent";
    const team=user.role==="manager" ? await teamIds(user) : null;
    if(team && data.action==="commit") return fail("Agent Studio access required.",403);
    if(data.action==="slots"){
      const start=localTime(data.start);
      if(!start || start<=Date.now() || start%1800000!==0)return fail("Choose a future time on the hour or half hour in IST.");
      const result=await pool().query(`INSERT INTO appointment_slots(org_id,created_by,provider,starts_at)
        SELECT $1,$2,$3,$4::timestamptz + n * interval '30 minutes' FROM generate_series(0,$5::int-1) n
        ON CONFLICT DO NOTHING`,[...owner,data.provider.replace(/\s+/g," "),new Date(start),data.count]);
      return Response.json({added:result.rowCount});
    }
    if(data.action==="cancel"){
      const result=await pool().query(`UPDATE appointments b SET cancelled_at=now(),cancelled_by=$2
        FROM appointment_slots s,agent_actions a WHERE b.slot_id=s.id AND b.action_id=a.id AND b.org_id=$1 AND b.id=$3
        AND b.cancelled_at IS NULL AND s.starts_at>now() AND ($4 OR s.created_by=$2 OR a.performed_by=$2)
        AND ($5::uuid[] IS NULL OR (s.created_by=ANY($5) AND a.performed_by=ANY($5)))`,
        [...owner,data.appointment,manager,team]);
      return result.rowCount?Response.json({ok:true}):fail("Appointment no longer available.",409);
    }
    const db=await pool().connect();
    try{
      await db.query("BEGIN");
      let result;
      if(data.action==="remove"){
        const slot=await db.query(`SELECT id FROM appointment_slots WHERE org_id=$1 AND (created_by=$2 OR $4)
          AND id=$3 AND ($5::uuid[] IS NULL OR created_by=ANY($5)) FOR UPDATE`,[...owner,data.slot,manager,team]);
        if(!slot.rowCount)throw new ActionError("Slot unavailable.");
        const removed=await db.query("UPDATE appointment_slots SET closed_at=now() WHERE id=$1 AND closed_at IS NULL AND NOT EXISTS(SELECT FROM appointments WHERE slot_id=$1 AND cancelled_at IS NULL)",[data.slot]);
        if(!removed.rowCount)throw new ActionError("This slot is already closed or booked.");
        result={ok:true};
      }else result=await commit(db,user,data);
      await db.query("COMMIT");
      return Response.json(result);
    }catch(error){await db.query("ROLLBACK");throw error;}
    finally{db.release();}
  }catch(error){return handle(error);}
}
