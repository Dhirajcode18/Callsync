import {z} from "zod";
import {AuthError,requireRole} from "@/lib/auth/session";
import {pool} from "@/lib/db/pool";
import {sessionSchema} from "@/lib/agent-history";

const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const json=(value:unknown,status=200)=>Response.json(value,{status,headers});
const invalid=()=>json({error:"Invalid history request."},400);
const missing=()=>json({error:"Session unavailable."},404);
const owner="org_id=$1 AND user_id=$2 AND id=$3";
const credit=z.number().min(0).max(999999999).nullable();
const usage=z.object({sarvam:credit,livekit:credit});

async function handle(req:Request){
  try{
    const {orgId,userId,mode}=await requireRole(["super_admin","agent"]);
    if(mode!=="postgres")return json({error:"Sign in to use history."},403);
    const params=new URL(req.url).searchParams;
    const id=params.get("id");
    if(req.method!=="GET" && req.headers.get("sec-fetch-site")==="cross-site")return json({error:"Forbidden"},403);
    const db=pool();
    if(req.method==="POST"){
      const length=Number(req.headers.get("content-length"));
      if(!length || length>6*1024*1024)return json({error:"Invalid recording size."},413);
      const form=await req.formData().catch(()=>null);
      const parsed=sessionSchema.safeParse(JSON.parse(String(form?.get("session")??"null")));
      if(!parsed.success)return invalid();
      const s=parsed.data;
      const file=form?.get("audio");
      let audio:Buffer|null=null;
      let mime:string|null=null;
      if(file!=null){
        if(typeof file==="string" || !s.recordConsent || s.channel!=="voice" || !file.size || file.size>5*1024*1024)return invalid();
        mime=file.type.split(";")[0];
        audio=Buffer.from(await file.arrayBuffer());
        if(!(mime==="audio/webm" && audio.subarray(0,4).toString("hex")==="1a45dfa3" ||
             mime==="audio/mp4" && audio.toString("ascii",4,8)==="ftyp" ||
             mime==="audio/ogg" && audio.toString("ascii",0,4)==="OggS"))return invalid();
      }
      if(s.channel!=="voice" && (s.seconds || !s.transcript?.length || s.outcome!=="completed"))return invalid();
      const result=await db.query(`INSERT INTO agent_history
        (org_id,user_id,id,agent_id,agent_name,channel,language,started_at,seconds,outcome,transcript,audio,mime)
        SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13
        WHERE $4::uuid IS NULL OR EXISTS(SELECT 1 FROM voice_drafts WHERE org_id=$1 AND user_id=$2 AND id=$4)
        ON CONFLICT(id) DO NOTHING`,[orgId,userId,s.id,s.agentId??null,s.name,s.channel,s.language,s.started,s.seconds,s.outcome,
          s.transcript?JSON.stringify(s.transcript):null,audio,mime]);
      if(!result.rowCount && !(await db.query("SELECT id FROM agent_history WHERE "+owner,[orgId,userId,s.id])).rowCount)return missing();
      return json({id:s.id});
    }
    if(req.method==="GET" && id===null){
      const result=await db.query(`SELECT h.id,h.agent_name AS name,h.channel,h.language,h.started_at AS started,
        h.seconds,h.outcome,h.mime IS NOT NULL AS recorded,jsonb_array_length(h.transcript) AS messages,
        h.sarvam::float8,h.livekit::float8,ARRAY(SELECT DISTINCT CASE WHEN b.cancelled_at IS NOT NULL THEN 'cancelledBooking' ELSE a.kind END
        FROM agent_actions a LEFT JOIN appointments b ON b.action_id=a.id WHERE a.history_id=h.id AND a.org_id=h.org_id AND a.performed_by=h.user_id) AS actions
        FROM agent_history h WHERE h.org_id=$1 AND h.user_id=$2 ORDER BY h.started_at DESC,h.id`,[orgId,userId]);
      return json(result.rows);
    }
    if(!z.uuid().safeParse(id).success)return invalid();
    const args=[orgId,userId,id];
    if(req.method==="DELETE"){
      if(req.headers.get("x-confirm-delete")!=="yes")return invalid();
      return (await db.query("DELETE FROM agent_history WHERE "+owner,args)).rowCount?json({ok:true}):missing();
    }
    if(req.method==="PATCH"){
      const data=usage.safeParse(await req.json());
      if(!data.success)return invalid();
      const result=await db.query("UPDATE agent_history SET sarvam=$4,livekit=$5 WHERE "+owner+
        " AND channel!='local' AND (channel='voice' OR $5::numeric IS NULL)",[...args,data.data.sarvam,data.data.livekit]);
      return result.rowCount?json({ok:true}):missing();
    }
    if(params.has("audio")){
      const {rows:[row]}=await db.query("SELECT audio,mime FROM agent_history WHERE "+owner+" AND audio IS NOT NULL",args);
      if(!row)return missing();
      const ext=row.mime.split("/")[1];
      return new Response(new Uint8Array(row.audio),{headers:{...headers,"Content-Type":row.mime,
        "Content-Disposition":(params.has("download")?"attachment":"inline")+'; filename="call-'+id+'.'+ext+'"'}});
    }
    const {rows:[row]}=await db.query("SELECT transcript FROM agent_history WHERE "+owner,args);
    return row?json(row):missing();
  }catch(error){
    if(error instanceof AuthError)return json({error:error.message},error.status);
    if(error instanceof SyntaxError)return invalid();
    return json({error:"Could not access history."},503);
  }
}
export {handle as GET,handle as POST,handle as DELETE,handle as PATCH};
