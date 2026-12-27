import { requireRole, AuthError } from "@/lib/auth/session";
import { askSarvam, paidChat } from "@/lib/agent-text";
import { retrieve } from "@/lib/knowledge";
import { pool } from "@/lib/db/pool";

export async function POST(request:Request) {
  const fail=(error:string,status:number)=>Response.json({error},{status});
  if (request.headers.get("content-type")!=="application/json" ||
      request.headers.get("sec-fetch-site")==="cross-site") {
    return fail("Invalid request.",403);
  }
  try {
    const session=await requireRole(["super_admin","agent"]);
    if(session.mode!=="postgres") return fail("Sign in to use Sarvam.",403);
    const allowed=await pool().query("SELECT id FROM organizations WHERE id=$1 AND paid_chat_enabled",[session.orgId]);
    if(!allowed.rowCount)return fail("Paid chat is disabled for this organization.",403);
    const input=paidChat.safeParse(await request.json().catch(()=>null));
    if(!input.success) return fail("Check the message and confirm this paid request.",400);
    const key=process.env.SARVAM_API_KEY?.trim();
    if(!key) return fail("Sarvam is not configured. Use local simulation.",503);
    const matches=await retrieve(session,input.data.profile.sourceIds??[],input.data.message);
    const result=await askSarvam(input.data,key,fetch,matches);
    if(result.error) return fail(result.error,502);
    return Response.json({...result,sources:[...new Set(matches.map(m=>m.title))]},{headers:{"Cache-Control":"no-store"}});
  } catch(error) {
    if(error instanceof AuthError) return fail(error.message,error.status);
    return fail("No reply received. This request may have used credits. It was not retried.",502);
  }
}
