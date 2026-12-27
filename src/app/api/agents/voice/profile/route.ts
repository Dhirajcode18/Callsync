import { z } from "zod";
import { AuthError, requireRole } from "@/lib/auth/session";
import { pool } from "@/lib/db/pool";
import { voiceProfile } from "@/lib/voice-profile";
import { ownsSources } from "@/lib/knowledge";

const changes = z.discriminatedUnion("action", [
  z.object({action:z.literal("create"), profile:voiceProfile}),
  z.object({
    action:z.enum(["save","publish","unpublish"]),
    id:z.uuid(), revision:z.number().int().positive(), profile:voiceProfile,
  }),
]);
const columns = "id,profile,published,published_at,updated_at,revision";

async function studio(request?: Request) {
  try {
    const session = await requireRole(["super_admin","agent"]);
    if (session.mode !== "postgres") throw new AuthError("Sign in to manage agents.",403);
    const owner = [session.orgId,session.userId];
    const db = pool();
    if (!request) {
      const org = await db.query("SELECT name FROM organizations WHERE id=$1",[session.orgId]);
      const agents = await db.query(
        `SELECT ${columns} FROM voice_drafts WHERE org_id=$1 AND user_id=$2 ORDER BY updated_at DESC`,owner);
      return Response.json({business:org.rows[0].name,agents:agents.rows},{headers:{"Cache-Control":"no-store"}});
    }
    if (request.headers.get("content-type") !== "application/json" ||
        request.headers.get("sec-fetch-site") === "cross-site") {
      return Response.json({error:"Invalid request."},{status:403});
    }
    const parsed = changes.safeParse(await request.json().catch(()=>null));
    if (!parsed.success) return Response.json({error:"Check your agent settings."},{status:400});
    const input = parsed.data;
    if(!await ownsSources(session,input.profile.sourceIds)) return Response.json({error:"A source is unavailable. Refresh the library."},{status:400});
    const result = input.action === "create"
      ? await db.query(`INSERT INTO voice_drafts(org_id,user_id,profile) VALUES ($1,$2,$3) RETURNING ${columns}`,
          [...owner,input.profile])
      : await db.query(
          `UPDATE voice_drafts SET profile=$3, revision=revision+1, updated_at=now(),
             demo_token=CASE WHEN $6='unpublish' THEN NULL ELSE demo_token END,
             published=CASE $6::text WHEN 'publish' THEN $3::jsonb WHEN 'unpublish' THEN NULL ELSE published END,
             published_at=CASE $6::text WHEN 'publish' THEN now() WHEN 'unpublish' THEN NULL ELSE published_at END
           WHERE org_id=$1 AND user_id=$2 AND id=$4 AND revision=$5 RETURNING ${columns}`,
          [...owner,input.profile,input.id,input.revision,input.action]);
    if (!result.rowCount) return Response.json({error:"This agent changed in another tab. Reload before saving."},{status:409});
    return Response.json({agent:result.rows[0]});
  } catch (error) {
    if (error instanceof AuthError) return Response.json({error:error.message},{status:error.status});
    return Response.json({error:"Could not access your agents. Please retry."},{status:503});
  }
}

export function GET() { return studio(); }
export function PUT(request:Request) { return studio(request); }
