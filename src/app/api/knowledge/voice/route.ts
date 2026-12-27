import { verifyGrant } from "@/lib/knowledge-grant";
import { querySchema, retrieve } from "@/lib/knowledge";

export async function POST(req:Request){
  const key=process.env.LIVEKIT_API_SECRET;
  const scope=key && verifyGrant(req.headers.get("authorization")?.replace(/^Bearer /,"") || "",key);
  if(!scope) return new Response(null,{status:403});
  const question=querySchema.safeParse((await req.json().catch(()=>null))?.question);
  if(!question.success) return new Response(null,{status:400});
  return Response.json({matches:await retrieve(scope,scope.ids,question.data)},{headers:{"Cache-Control":"no-store"}});
}
