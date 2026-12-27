import {greeting} from "@/lib/voice-profile";
import {z} from "zod";
import {publicAgent} from "@/lib/public-agent";
import {simulate} from "@/lib/agent-simulation";
import {retrieve} from "@/lib/knowledge";

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request,{params}:{params:Promise<{token:string}>}){
  if(!request.headers.get("content-type")?.startsWith("application/json"))return json({error:"Expected a question."},415);
  const input=z.object({question:z.string().trim().min(1).max(500)}).safeParse(await request.json().catch(()=>null));
  if(!input.success)return json({error:"Enter a question of up to 500 characters."},400);
  try{
    const agent=await publicAgent((await params).token);
    if(!agent)return json({error:"This demo link is no longer available."},404);
    const profile=agent.published;
    const [match]=await retrieve({orgId:agent.org_id,userId:agent.user_id},profile.sourceIds ?? [],input.data.question);
    const text=match?.kind==="faq"?match.content.replace(/^[^?]+\?\s*/,""):match?.content;
    return json({answer:text || simulate(profile,input.data.question)});
  }catch{return json({error:"The demo could not answer. Please try again."},503);}
}


export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
  const agent=await publicAgent((await params).token);
  if(!agent)return json(null,404);
  const {name,business}=agent.published;
  return json({name,business,opening:greeting(agent.published)});
}
