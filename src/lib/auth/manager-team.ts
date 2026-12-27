import {pool} from "@/lib/db/pool";
import {AuthError, type VerifiedSession} from "./session";
import {normalizePhoneNumber} from "@/lib/dal/store-fallback";

export async function teamIds(session: VerifiedSession): Promise<string[]> {
  const {rows} = await pool().query<{id:string}>(`SELECT id FROM users
    WHERE org_id=$1 AND role='agent' AND manager_id=$2 AND is_active`, [session.orgId,session.userId]);
  return [session.userId,...rows.map(row=>row.id)];
}

// A handoff makes the contact available without sharing unrelated activity.
const teamContacts = `SELECT id FROM contacts WHERE org_id=$1 AND owner_id=ANY($2::uuid[])
  UNION SELECT contact_id FROM leads WHERE org_id=$1 AND assigned_to=ANY($2)
  UNION SELECT contact_id FROM tasks WHERE org_id=$1 AND assigned_to=ANY($2)
  UNION SELECT contact_id FROM tickets WHERE org_id=$1 AND assigned_to=ANY($2)
  UNION SELECT contact_id FROM calls WHERE org_id=$1 AND agent_id=ANY($2)
  UNION SELECT contact_id FROM messages WHERE org_id=$1 AND assigned_agent_id=ANY($2)`;

export async function managerWorkspace(session: VerifiedSession) {
  const params = [session.orgId, await teamIds(session)];
  const team = async (sql:string) => (await pool().query(sql,params)).rows;
  const shared = async (sql:string) => (await pool().query(sql,[session.orgId])).rows;
  const [[organization],agents,contacts,leads,tasks,tickets,calls,messages,campaigns,leadStages,products,templates] =
    await Promise.all([
      shared("SELECT id,name,slug,created_at,'{}'::jsonb AS settings FROM organizations WHERE id=$1"),
      team("SELECT id,org_id,full_name,email,role,status,is_active,created_at FROM users WHERE org_id=$1 AND id=ANY($2) ORDER BY full_name"),
      team(`SELECT * FROM contacts WHERE org_id=$1 AND id IN (${teamContacts}) ORDER BY created_at DESC`),
      team("SELECT * FROM leads WHERE org_id=$1 AND assigned_to=ANY($2) ORDER BY created_at DESC"),
      team("SELECT * FROM tasks WHERE org_id=$1 AND assigned_to=ANY($2) ORDER BY created_at DESC"),
      team("SELECT * FROM tickets WHERE org_id=$1 AND assigned_to=ANY($2) ORDER BY created_at DESC"),
      team("SELECT * FROM calls WHERE org_id=$1 AND agent_id=ANY($2) ORDER BY created_at DESC"),
      team("SELECT * FROM messages WHERE org_id=$1 AND assigned_agent_id=ANY($2) ORDER BY created_at"),
      team("SELECT * FROM campaigns WHERE org_id=$1 AND created_by=ANY($2) ORDER BY created_at DESC"),
      shared("SELECT * FROM lead_stages WHERE org_id=$1 ORDER BY sort_order"),
      shared("SELECT * FROM products WHERE org_id=$1 ORDER BY created_at DESC"),
      shared("SELECT * FROM message_templates WHERE org_id=$1 ORDER BY created_at DESC"),
    ]);
  return {organization,agents,contacts,leads,tasks,tickets,calls,messages,campaigns,leadStages,products,templates,
    userGroups:[],segments:[],dids:[],ivrFlows:[],blockedNumbers:[],digitalAssets:[],workflows:[],importLogs:[]};
}

const allowed = new Set(["createContactAction","createLeadAction","moveLeadStageAction","bulkAssignLeadsAction",
  "createTaskAction","updateTaskStatusAction","createTicketAction","updateTicketStatusAction",
  "sendOmnichannelMessageAction","saveCallDispositionAction","createCampaignAction"]);

export async function checkManagerAction(session:VerifiedSession,action:string,payload:unknown) {
  const deny = () => { throw new AuthError("This action is outside your team permissions.",403); };
  if (!allowed.has(action)) return deny();
  if (session.mode!=="postgres") return;
  const team = await teamIds(session);
  const p = (payload ?? {}) as Record<string,unknown>;
  for(const id of [p.assigned_to,p.agent_id]) {
    if(id!=null && !team.includes(String(id))) deny();
  }
  const db = pool();
  const org = session.orgId;
  if(p.contact_id!=null && !(await db.query(`SELECT 1 WHERE $3::uuid IN (${teamContacts})`,[org,team,p.contact_id])).rowCount) deny();
  const leads = Array.isArray(p.lead_ids) ? p.lead_ids : p.lead_id!=null ? [p.lead_id] : [];
  if(leads.length && (await db.query("SELECT id FROM leads WHERE org_id=$1 AND assigned_to=ANY($2) AND id=ANY($3)",
    [org,team,leads])).rowCount!==leads.length) deny();
  if(p.task_id!=null && !(await db.query("SELECT id FROM tasks WHERE org_id=$1 AND assigned_to=ANY($2) AND id=$3",[org,team,p.task_id])).rowCount) deny();
  if(p.ticket_id!=null && !(await db.query("SELECT id FROM tickets WHERE org_id=$1 AND assigned_to=ANY($2) AND id=$3",[org,team,p.ticket_id])).rowCount) deny();
  if(p.stage_id!=null && !(await db.query("SELECT id FROM lead_stages WHERE org_id=$1 AND id=$2",[org,p.stage_id])).rowCount) deny();
  if(action==="createContactAction" && typeof p.phone==="string" && (await db.query(
    `SELECT id FROM contacts WHERE org_id=$1 AND phone=$3 AND NOT EXISTS (SELECT FROM (${teamContacts}) visible WHERE visible.id=contacts.id)`,
    [org,team,normalizePhoneNumber(p.phone)])).rowCount) deny();
  if(action==="createLeadAction" && (await db.query(`SELECT id FROM leads WHERE org_id=$1 AND status='open'
    AND contact_id=$3 AND (assigned_to IS NULL OR NOT assigned_to=ANY($2))`,[org,team,p.contact_id])).rowCount) deny();
  if(action==="saveCallDispositionAction" && (await db.query(`SELECT id FROM calls WHERE provider_call_sid=$3
    AND (org_id<>$1 OR agent_id IS NULL OR NOT agent_id=ANY($2))`,[org,team,p.provider_call_sid])).rowCount) deny();
  if(action==="createCampaignAction"){
    if(p.segment_id) deny();
    if(p.template_id && !(await db.query("SELECT id FROM message_templates WHERE org_id=$1 AND id=$2",[org,p.template_id])).rowCount) deny();
  }
}
