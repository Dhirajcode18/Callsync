import { AuthError, requireRole } from "@/lib/auth/session";
import { pool } from "@/lib/db/pool";

export async function GET() {
  try {
    const session = await requireRole(["super_admin","agent"]);
    if (session.mode !== "postgres") return Response.json({ready:false},{status:403});
    const {rows:[org]}=await pool().query("SELECT voice_enabled FROM organizations WHERE id=$1 AND access_enabled",[session.orgId]);
    if (!org?.voice_enabled) return Response.json({ready:false,reason:"Browser voice is disabled for this organization. A platform administrator can enable it in Services. You can still test paths free in the flow builder."});
    if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET || !process.env.LIVEKIT_URL?.startsWith("wss://"))
      return Response.json({ready:false,reason:"LiveKit settings are incomplete. Check the server configuration."});
  } catch (error) {
    return Response.json({ready:false,reason:"Could not check voice access. Refresh the page and try again."},{status:error instanceof AuthError ? error.status : 503});
  }
  // The development worker exposes a local-only health endpoint.
  if (process.env.NODE_ENV !== "development") return Response.json({ready:null});
  try {
    const worker = await fetch("http://127.0.0.1:8081/", {
      signal:AbortSignal.timeout(2000), cache:"no-store", redirect:"error",
    });
    return Response.json({ready:worker.ok && (await worker.text()).trim()==="OK"});
  } catch {
    return Response.json({ready:false});
  }
}
