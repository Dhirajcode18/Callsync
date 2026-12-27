import { spawn } from "node:child_process";
import path from "node:path";
import { z } from "zod";
import { AuthError,requireRole } from "@/lib/auth/session";
import { pool } from "@/lib/db/pool";
import { passages,querySchema,retrieve,selection } from "@/lib/knowledge";

const kinds=["txt","md","csv","docx","xlsx","xls","pdf","web","faq","note"] as const;
const changes=z.discriminatedUnion("action",[
  z.object({action:z.literal("search"),ids:selection.optional(),question:querySchema}),
  z.object({action:z.literal("web"),url:z.url().max(2048)}),
  z.object({action:z.literal("remove"),id:z.uuid(),revision:z.number().int()}),
  z.object({action:z.literal("save"),id:z.uuid().optional(),revision:z.number().int().optional(),
    title:z.string().trim().min(1).max(180),kind:z.enum(kinds),origin:z.string().max(2048).nullish(),
    body:z.string().trim().min(1).max(150000)}),
]);
const fail=(error:string,status=400)=>Response.json({error},{status});

async function extract(kind:string,input:Buffer) {
  const python=process.env.KNOWLEDGE_PYTHON || path.join(process.cwd(),".venv",
    process.platform==="win32"?"Scripts/python.exe":"bin/python");
  const output=await new Promise<string>((resolve,reject)=>{
    const child=spawn(python,["-I",path.join(process.cwd(),"scripts","knowledge_extract.py"),kind],{
      windowsHide:true,timeout:25000,env:{NODE_ENV:process.env.NODE_ENV,SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TEMP:process.env.TEMP},
      stdio:["pipe","pipe","ignore"],
    });
    let value="";
    child.stdout.setEncoding("utf8").on("data",chunk=>{value+=chunk;});
    child.on("error",reject);
    child.on("close",code=>code===0?resolve(value):reject(new Error()));
    child.stdin.on("error",reject);
    child.stdin.end(input);
  }).catch(()=>null);
  if(!output) return fail("Import unavailable. Check the local Python readers or try a smaller source.",503);
  const data=JSON.parse(output);
  return data.error?fail(data.error):Response.json({kind,body:data.body});
}

async function handle(req:Request){
  try {
    const session=await requireRole(["super_admin","agent"]);
    if(session.mode!=="postgres") return fail("Sign in to use knowledge.",403);
    const owner=[session.orgId,session.userId];
    const db=pool();
    if(req.method==="GET"){
      const id=new URL(req.url).searchParams.get("id");
      if(id){
        if(!z.uuid().safeParse(id).success) return fail("Invalid source.");
        const {rows}=await db.query("SELECT id,title,origin,kind,body,revision FROM knowledge_sources WHERE org_id=$1 AND user_id=$2 AND id=$3",[...owner,id]);
        return rows.length?Response.json(rows[0],{headers:{"Cache-Control":"no-store"}}):fail("Source unavailable.",404);
      }
      const {rows}=await db.query(`SELECT s.id,s.title,s.kind,s.origin,s.revision,length(s.body) AS size,
        (SELECT count(*)::int FROM voice_drafts d WHERE d.org_id=$1 AND d.user_id=$2
         AND ((d.profile->'sourceIds') ? s.id::text OR (d.published->'sourceIds') ? s.id::text)) AS uses
        FROM knowledge_sources s WHERE s.org_id=$1 AND s.user_id=$2 ORDER BY s.updated_at DESC`,owner);
      return Response.json({sources:rows},{headers:{"Cache-Control":"no-store"}});
    }
    if(req.headers.get("sec-fetch-site")==="cross-site") return fail("Invalid request.",403);
    if(Number(req.headers.get("content-length"))>5100000) return fail("Choose a file under 5 MB.",413);
    const type=req.headers.get("content-type") || "";
    if(type.startsWith("multipart/form-data")){
      if(req.headers.get("x-knowledge-import")!=="1") return fail("Invalid upload.",403);
      const file=(await req.formData()).get("file");
      if(!(file instanceof File) || !file.size || file.size>5000000) return fail("Choose a file up to 5 MB.");
      const kind=file.name.split(".").pop()?.toLowerCase();
      if(!kind || !kinds.slice(0,7).some(k=>k===kind)) return fail("Unsupported document type.");
      return extract(kind,Buffer.from(await file.arrayBuffer()));
    }
    if(type!=="application/json") return fail("Expected JSON.");
    const parsed=changes.safeParse(await req.json().catch(()=>null));
    if(!parsed.success) return fail("Check your title, source size and selection.");
    const input=parsed.data;
    if(input.action==="search") return Response.json({matches:await retrieve(session,input.ids,input.question)});
    if(input.action==="web") return extract("web",Buffer.from(input.url));
    if(input.action==="remove"){
      const result=await db.query(`DELETE FROM knowledge_sources s WHERE s.org_id=$1 AND s.user_id=$2
        AND id=$3 AND revision=$4 AND NOT EXISTS (SELECT FROM voice_drafts d WHERE d.org_id=$1 AND d.user_id=$2
          AND ((d.profile->'sourceIds') ? s.id::text OR (d.published->'sourceIds') ? s.id::text))`,[...owner,input.id,input.revision]);
      return result.rowCount?Response.json({ok:true}):fail("Detach this source from drafts and published versions first, or reload the library.",409);
    }
    if(input.body.includes("\0") || input.title.includes("\0")) return fail("Unsupported characters in source.");
    const pieces=passages(input.body,input.title,input.kind);
    const client=await db.connect();
    try {
      await client.query("BEGIN");
      const fields=[...owner,input.title,input.body,input.kind,input.origin || null];
      const {rows}=input.id
        ? await client.query(`UPDATE knowledge_sources SET title=$3,body=$4,kind=$5,origin=$6,
          revision=revision+1,updated_at=now() WHERE org_id=$1 AND user_id=$2 AND id=$7 AND revision=$8 RETURNING id`,
          [...fields,input.id,input.revision])
        : await client.query("INSERT INTO knowledge_sources(org_id,user_id,title,body,kind,origin) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",fields);
      if(!rows.length) throw new RangeError("Source changed or unavailable. Reopen it before saving.");
      const id=rows[0].id;
      await client.query("DELETE FROM knowledge_passages WHERE source_id=$1",[id]);
      await client.query(`INSERT INTO knowledge_passages(source_id,position,content,terms,weights)
        SELECT $1,position,content,terms,weights FROM jsonb_to_recordset($2::jsonb)
          AS item(position integer,content text,terms text[],weights jsonb)`,[id,JSON.stringify(pieces)]);
      await client.query("COMMIT");
      return Response.json({id});
    }catch(error){await client.query("ROLLBACK");throw error;}
    finally{client.release();}
  }catch(error){
    if(error instanceof AuthError) return fail(error.message,error.status);
    if(error instanceof RangeError) return fail(error.message);
    return fail("Could not process this source. Try again.",500);
  }
}

export function GET(req:Request){return handle(req);}
export function POST(req:Request){return handle(req);}

