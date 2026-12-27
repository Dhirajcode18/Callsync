import { z } from "zod";
import { AuthError, requireRole } from "@/lib/auth/session";
import { pool } from "@/lib/db/pool";
import { sampleNumbers } from "@/lib/sample-phone";
import { greeting } from "@/lib/voice-profile";

const number = z.enum(sampleNumbers);
const command = z.discriminatedUnion("action", [
  z.object({action: z.literal("assign"), number, agentId: z.uuid()}),
  z.object({action: z.literal("remove"), number}),
  z.object({action: z.literal("simulate"), number}),
]);
const json = (value: unknown, status = 200) =>
  Response.json(value, {status, headers: {"Cache-Control": "private, no-store"}});

async function handle(request: Request) {
  try {
    const session = await requireRole(["super_admin"]);
    if (session.mode !== "postgres") return json({error: "Sign in to your workspace to manage numbers."}, 403);
    const org = session.orgId;
    const db = pool();
    if (request.method === "GET") {
      const [agents, routes] = await Promise.all([
        db.query(`SELECT id, published->>'name' AS name FROM voice_drafts
          WHERE org_id=$1 AND published IS NOT NULL ORDER BY name,id`, [org]),
        db.query(`SELECT r.number,r.agent_id,v.published IS NOT NULL AS published
          FROM sample_phone_routes r JOIN voice_drafts v ON v.id=r.agent_id AND v.org_id=r.org_id
          WHERE r.org_id=$1`, [org]),
      ]);
      return json({agents: agents.rows, routes: routes.rows});
    }
    if (!request.headers.get("content-type")?.startsWith("application/json") || request.headers.get("sec-fetch-site") === "cross-site")
      return json({error: "Invalid request."}, 403);
    const parsed = command.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return json({error: "Choose a sample number and a valid action."}, 400);
    const data = parsed.data;
    if (data.action === "assign") {
      const saved = await db.query(`INSERT INTO sample_phone_routes(org_id,number,agent_id)
        SELECT org_id,$2,id FROM voice_drafts WHERE org_id=$1 AND id=$3 AND published IS NOT NULL
        ON CONFLICT(org_id,number) DO UPDATE SET agent_id=EXCLUDED.agent_id`, [org,data.number,data.agentId]);
      return saved.rowCount ? json({ok:true}) : json({error:"This agent is unavailable. Refresh the page and choose a published agent."},409);
    }
    if (data.action === "remove") {
      await db.query("DELETE FROM sample_phone_routes WHERE org_id=$1 AND number=$2", [org,data.number]);
      return json({ok:true});
    }
    const {rows:[agent]} = await db.query(`SELECT v.published FROM sample_phone_routes r
      JOIN voice_drafts v ON v.org_id=r.org_id AND v.id=r.agent_id
      WHERE r.org_id=$1 AND r.number=$2 AND v.published IS NOT NULL`, [org,data.number]);
    if (!agent) return json({error:"This number needs a published agent before it can answer."},409);
    return json({name:agent.published.name, language:agent.published.language, greeting:greeting(agent.published)});
  } catch (error) {
    if (error instanceof AuthError) return json({error:error.message},error.status);
    return json({error:"Could not access sample phone numbers. Please try again."},503);
  }
}

export {handle as GET, handle as POST};
