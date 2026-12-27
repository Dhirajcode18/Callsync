import {cookies} from "next/headers";
import {configured,pool} from "@/lib/db/pool";
import {cookieName} from "@/lib/db/identity";
import {portalClient} from "@/lib/auth/client-portal";

const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});

export async function GET(request:Request){
  const params=new URL(request.url).searchParams;
  const slug=params.get("slug");
  if(!configured() || (slug!==null && (!slug || slug.length>100)))return json(null,404);
  const client=await portalClient((await cookies()).get(cookieName)?.value);
  if(params.get("screen")==="login"){
    if(client?.slug===slug)return json({signedIn:true});
    const {rows:[organization]}=await pool().query<{name:string;access_enabled:boolean}>(
      "SELECT name,access_enabled FROM organizations WHERE slug=$1",[slug]);
    return organization ? json({...organization,signedIn:false}) : json(null,404);
  }
  if(!client || (slug!==null && client.slug!==slug))return json(null,401);
  if(slug===null)return json({slug:client.slug});
  const owner=[client.org_id,client.id];
  const tab=params.get("tab");
  const appointments=tab==="appointments" ? (await pool().query(`SELECT b.id,s.provider,s.starts_at,b.cancelled_at
    FROM appointments b JOIN agent_actions a ON a.id=b.action_id AND a.org_id=b.org_id
    JOIN appointment_slots s ON s.id=b.slot_id AND s.org_id=b.org_id
    WHERE b.org_id=$1 AND a.contact_id=$2 ORDER BY s.starts_at DESC`,owner)).rows : [];
  const tickets=tab==="support" ? (await pool().query(
    "SELECT id,subject,status FROM tickets WHERE org_id=$1 AND contact_id=$2 ORDER BY created_at DESC",owner)).rows : [];
  return json({name:client.name,full_name:client.full_name,appointments,tickets});
}
