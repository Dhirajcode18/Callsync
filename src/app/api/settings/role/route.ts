import {cookies} from "next/headers";
import {identity, cookieName, digest} from "@/lib/db/identity";
import {configured, pool} from "@/lib/db/pool";

const json = (value: unknown, status=200) => Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});

async function handle(request: Request) {
  try {
    const token = (await cookies()).get(cookieName)?.value;
    if (!token || !configured()) return json({error:"Sign in to manage your role."},401);
    const profile = await identity(token,request.headers.get("host"));
    if (!profile?.is_active || !profile.org_id) return json({error:"An active workspace login is required."},403);
    let role = profile.role;
    if (request.method === "PUT") {
      const origin = request.headers.get("origin");
      if (origin && new URL(origin).host !== request.headers.get("host")) return json({error:"Invalid request."},403);
      if (!request.headers.get("content-type")?.startsWith("application/json") || request.headers.get("sec-fetch-site")==="cross-site")
        return json({error:"Invalid request."},403);
      const data = await request.json().catch(()=>null);
      if (!profile.testRoles.includes(data?.role)) return json({error:"Your workspace role is assigned to your account."},403);
      role = data.role;
      const result = await pool().query("UPDATE account_sessions SET selected_role=$1 WHERE token_hash=$2 AND expires_at>now()",[role,digest(token)]);
      if (!result.rowCount) return json({error:"Please sign in again."},401);
    }
    return json({choices:profile.testRoles,session:{role,mode:"postgres",userId:profile.id,email:profile.email,
      fullName:profile.full_name,companyName:profile.company_name}});
  } catch { return json({error:"Could not load your role settings."},503); }
}
export {handle as GET, handle as PUT};
