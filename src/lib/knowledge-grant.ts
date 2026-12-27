import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { selection, type Owner } from "./knowledge";

const scope=z.object({orgId:z.uuid(),userId:z.uuid(),ids:selection,expires:z.number()});

function signature(payload:string,key:string){
  return createHmac("sha256",key).update("knowledge-v1:"+payload).digest("base64url");
}

export function grant(owner:Owner,ids:string[],key:string){
  const payload=Buffer.from(JSON.stringify({
    orgId:owner.orgId,userId:owner.userId,ids,expires:Date.now()+300000,
  })).toString("base64url");
  return payload+"."+signature(payload,key);
}

export function verifyGrant(value:string,key:string){
  const [payload,sig,...rest]=value.split(".");
  if(!payload || !sig || rest.length || payload.length>1400) return null;
  const expected=Buffer.from(signature(payload,key));
  const actual=Buffer.from(sig);
  if(actual.length!==expected.length || !timingSafeEqual(actual,expected)) return null;
  const result=scope.safeParse(JSON.parse(Buffer.from(payload,"base64url").toString()));
  return result.success && result.data.expires>Date.now()?result.data:null;
}
