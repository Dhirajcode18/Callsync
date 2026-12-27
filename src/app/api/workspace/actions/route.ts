import {workspaceActions} from "@/actions/workspace";
import {AuthError,verifySession} from "@/lib/auth/session";
import {checkManagerAction} from "@/lib/auth/manager-team";
import {platformHost} from "@/lib/auth/platform-host";

const bodyLimit=1024*1024;

export async function POST(request:Request){
  const host=request.headers.get("host");
  const origin=request.headers.get("origin");
  if(!host || platformHost(host) || request.headers.get("sec-fetch-site")==="cross-site" ||
    (origin && URL.parse(origin)?.host!==host)){
    return Response.json({error:"Invalid request origin."},{status:403});
  }
  if(request.headers.get("content-type")?.split(";")[0]!=="application/json" || !request.body){
    return Response.json({error:"Expected a JSON action."},{status:415});
  }

  const reader=request.body.getReader();
  const decoder=new TextDecoder();
  let size=0;
  let body="";
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>bodyLimit){
        await reader.cancel();
        return Response.json({error:"Action payload is too large."},{status:413});
      }
      body+=decoder.decode(value,{stream:true});
    }
    body+=decoder.decode();
  }finally{
    reader.releaseLock();
  }
  let input:{action?:unknown;payload?:unknown}|null;
  try{
    input=JSON.parse(body);
  }catch{
    return Response.json({error:"Invalid JSON action."},{status:400});
  }
  if(typeof input?.action!=="string" || !Object.hasOwn(workspaceActions,input.action)){
    return Response.json({error:"Unknown workspace action."},{status:400});
  }
  const action=workspaceActions[input.action as keyof typeof workspaceActions];
  try{
    const session=await verifySession();
    if(session.role==="manager")await checkManagerAction(session,input.action,input.payload);
    return Response.json(await action(input.payload));
  }catch(error){
    if(error instanceof AuthError)return Response.json({error:error.message},{status:error.status});
    return Response.json({error:"Workspace action failed."},{status:400});
  }
}
