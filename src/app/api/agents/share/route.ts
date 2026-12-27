import {z} from "zod";
import {AuthError, requireRole} from "@/lib/auth/session";
import {pool} from "@/lib/db/pool";

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
async function handle(request:Request){
  try {
    const session=await requireRole(["super_admin"]);
    if(session.mode!=="postgres") return json({error:"Sign in to manage demo links."},403);
    const id=new URL(request.url).searchParams.get("id");
    if(!z.uuid().safeParse(id).success) return json({error:"Invalid agent."},400);
    const args=[session.orgId,session.userId,id];
    const owner="org_id=$1 AND user_id=$2 AND id=$3 AND published IS NOT NULL";
    let sql="SELECT demo_token FROM voice_drafts WHERE "+owner;
    if(request.method==="PUT"){
      if(!request.headers.get("content-type")?.startsWith("application/json") || request.headers.get("sec-fetch-site")==="cross-site")
        return json({error:"Invalid request."},403);
      const input=z.object({enabled:z.boolean()}).safeParse(await request.json().catch(()=>null));
      if(!input.success)return json({error:"Choose a sharing option."},400);
      const token=input.data.enabled?"COALESCE(demo_token,gen_random_uuid())":"NULL";
      sql="UPDATE voice_drafts SET demo_token="+token+" WHERE "+owner+" RETURNING demo_token";
    }
    const {rows:[row]}=await pool().query(sql,args);
    return row?json({path:row.demo_token?"/demo/agent/"+row.demo_token:null}):json({error:"Publish your agent to manage its demo link."},404);
  }catch(error){
    return error instanceof AuthError?json({error:error.message},error.status):json({error:"Could not access sharing settings."},503);
  }
}
export {handle as GET,handle as PUT};
