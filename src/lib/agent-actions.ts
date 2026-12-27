import { z } from "zod";

export const actionNames={
  lead:"Save lead",book:"Book appointment",followup:"Create follow-up",handoff:"Request staff help",
} as const;
export type ActionKind=keyof typeof actionNames;
export function isAction(kind:string):kind is ActionKind { return Object.hasOwn(actionNames,kind); }
export type AgentRef={id:string;revision:number;published:boolean};
export type Slot={id:string;provider:string;starts_at:string;appointment_id:string|null;
  full_name:string|null;phone:string|null;notes:string|null;can_manage:boolean;can_cancel:boolean};
export type Activity={id:string;kind:ActionKind;full_name:string;agent_name:string;notes:string;
  created_at:string;cancelled_at:string|null;due_at:string|null};
export type Calendar={slots:Slot[];activity:Activity[]};
export type Receipt={id:string;lead_id:string;appointment_id:string|null;ticket_id:string|null;task_id:string|null;full_name:string;provider:string|null;starts_at:string|null;cancelled_at:string|null};
export const displayTime=(date:string)=>new Date(date).toLocaleString("en-IN",{
  timeZone:"Asia/Kolkata",day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit",
});
export const indiaToday=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);

export function localTime(value:string){
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return null;
  const time=new Date(value+":00+05:30").getTime();
  return Number.isFinite(time) && new Date(time+19800000).toISOString().slice(0,16)===value ? time:null;
}

export const customer=z.object({
  name:z.string().trim().min(2).max(100),
  phone:z.string().trim().max(32).transform(value=>{
    const digits=value.replace(/[\s().-]/g,"").replace(/^00/,"+");
    if(/^0?[6-9]\d{9}$/.test(digits))return "+91"+digits.slice(-10);
    return digits.startsWith("+")?digits:"+"+digits;
  }).pipe(z.string().regex(/^\+[1-9]\d{7,14}$/)),
  email:z.union([z.literal(""),z.email().max(254)]),
  notes:z.string().trim().min(1).max(400),
});

export function extractCustomer(lines:string[]){
  const text=lines.join("\n");
  const name=text.match(/(?:my name is|name\s*:|i am|i'm)\s+([\p{L}\p{M}'-]+(?: [\p{L}\p{M}'-]+){0,2})/iu)?.[1] || "";
  return {
    name:/^(?:looking|interested|calling|trying|booking|here|a|an|available)\b/i.test(name)?"":name.split(/\s+(?:and|my|from|calling|looking|interested)\b/i)[0],
    phone:text.match(/(?:\+\d{1,3}[ -]?)?\d(?:[ -]?\d){9,11}\b/)?.[0] || "",
    email:text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0] || "",
    notes:lines.find(line=>/appointment|book|schedule|interested|enquiry|callback|follow.up|service/i.test(line))?.slice(0,400) || "",
  };
}

export async function actionsRequest<T>(body?:object):Promise<T>{
  const res=await fetch("/api/agents/actions",body?{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
  }:{cache:"no-store"});
  const result=await res.json();
  if(!res.ok)throw Error(result.error || "The request failed. Please retry.");
  return result;
}
