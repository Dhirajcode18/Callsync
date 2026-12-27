import { z } from "zod";
import { actionNames, isAction, type ActionKind } from "./agent-actions";

const id=z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/);
const block=z.object({
  id, kind:z.enum(["start","prompt","condition","knowledge","end","lead","book","followup","handoff"]),
  text:z.string().trim().max(180), x:z.number().finite(), y:z.number().finite(),
  next:id.optional(), otherwise:id.optional(),
});
export type Block=z.infer<typeof block>;
export type Flow=Block[];
export const labels={...actionNames,start:"Greeting",prompt:"Reply",condition:"Keyword check",knowledge:"Knowledge",end:"Closing"};
export const keywords=(text:string)=>text.split(",").map(value=>value.trim()).filter(Boolean);

export function flowError(flow:Flow):string {
  if(flow.length>20) return "Keep the flow under 21 blocks.";
  const nodes=new Map(flow.map(n=>[n.id,n]));
  if(nodes.size!==flow.length) return "Block IDs must be unique.";
  if(nodes.get("start")?.kind!=="start" || flow.filter(n=>n.kind==="start").length!==1)
    return "Use a single greeting as the start.";
  for(const [i,node] of flow.entries()){
    const name=labels[node.kind]+" "+(i+1);
    if(node.kind==="condition" && !/[\p{L}\p{N}]/u.test(node.text)) return name+" needs a keyword.";
    if(node.kind!=="start" && !node.text.trim()) return name+" needs text.";
    if(node.kind==="end" && node.next) return name+" cannot have a next block.";
    if(node.kind!=="end" && (!node.next || !nodes.has(node.next))) return "Connect the next path from "+name+".";
    if(node.kind==="condition"){
      if(!node.otherwise || !nodes.has(node.otherwise)) return "Connect the Otherwise path from "+name+".";
      if(node.next===node.otherwise) return name+" needs two different destinations.";
    }else if(node.otherwise) return "Only a keyword check can have two paths.";
  }
  const visiting=new Set<string>(),done=new Set<string>();
  function cycle(key:string):boolean{
    if(visiting.has(key)) return true;
    if(done.has(key)) return false;
    visiting.add(key);
    const node=nodes.get(key)!;
    if((node.next && cycle(node.next)) || (node.otherwise && cycle(node.otherwise))) return true;
    visiting.delete(key);
    done.add(key);
    return false;
  }
  if(cycle("start")) return "Remove the loop so every path reaches a closing.";
  const missing=flow.findIndex(n=>!done.has(n.id));
  return missing<0?"":"Connect block "+(missing+1)+" to a path from the greeting.";
}

export const flowSchema=z.array(block).min(2).max(20).superRefine((flow,ctx)=>{
  const message=flowError(flow);
  if(message) ctx.addIssue({code:"custom",message});
});

export function linearFlow(steps:string[]):Flow {
  const items=steps.filter(s=>s.trim());
  return [
    {id:"start",kind:"start",text:"",x:160,y:0,next:items.length?"p0":"end"},
    ...items.map((text,i):Block=>({id:"p"+i,kind:"prompt",text,x:160,y:155*(i+1),
      next:i+1<items.length?"p"+(i+1):"end"})),
    {id:"end",kind:"end",text:"Thank you for getting in touch. Have a great day!",x:160,y:155*(items.length+1)},
  ];
}

export function exampleFlow(clinic:boolean):Flow {
  return [
    {id:"start",kind:"start",text:"",x:155,y:0,next:"intent"},
    {id:"intent",kind:"condition",text:"book, appointment, schedule, booking, अपॉइंटमेंट",x:155,y:155,next:"ask",otherwise:"info"},
    {id:"ask",kind:"prompt",text:clinic?"Which department would you like to visit?":"Which service would you like to book?",x:0,y:330,next:"date"},
    {id:"info",kind:"knowledge",text:"Answer the question using the business details. Ask if they need anything else.",x:310,y:330,next:"end"},
    {id:"date",kind:"prompt",text:"Which day and time would you prefer?",x:0,y:490,next:"end"},
    {id:"end",kind:"end",text:"Thank you. Our team will need to confirm any appointment requests.",x:155,y:650},
  ];
}

export function inboundCallFlow():Flow {
  return [
    {id:"start",kind:"start",text:"",x:290,y:0,next:"staff"},
    {id:"staff",kind:"condition",text:"human, person, speak to someone, representative, manager, इंसान, मैनेजर",x:290,y:145,next:"help",otherwise:"callback"},
    {id:"help",kind:"handoff",text:"Explain that this test cannot transfer the call. Ask what the caller would like the team to help with.",x:0,y:330,next:"staffEnd"},
    {id:"staffEnd",kind:"end",text:"Thank the caller. Explain that the request needs staff review and say goodbye.",x:0,y:490},
    {id:"callback",kind:"condition",text:"call back, callback, call me, call later, वापस कॉल, कॉल बैक, कॉल करें",x:440,y:330,next:"time",otherwise:"answer"},
    {id:"time",kind:"prompt",text:"What day and time would you prefer for a callback?",x:290,y:510,next:"review"},
    {id:"answer",kind:"knowledge",text:"Answer the caller’s question from the business notes or linked sources. If unsure, say so. Ask whether that answers their question.",x:590,y:510,next:"infoEnd"},
    {id:"review",kind:"followup",text:"Repeat the requested callback time and ask if you heard it correctly. Do not promise a call.",x:290,y:665,next:"callbackEnd"},
    {id:"infoEnd",kind:"end",text:"Acknowledge their feedback and close politely. If they need more help, suggest contacting the team.",x:590,y:665},
    {id:"callbackEnd",kind:"end",text:"Thank the caller, acknowledge any correction and explain that staff must confirm the callback. Say goodbye.",x:290,y:820},
  ];
}

export function bookingFlow():Flow {
  return [
    {id:"start",kind:"start",text:"",x:155,y:0,next:"intent"},
    {id:"intent",kind:"condition",text:"book, appointment, schedule, booking, अपॉइंटमेंट",x:155,y:155,next:"booking",otherwise:"info"},
    {id:"booking",kind:"book",text:"Let's check the available appointment times. Please review the details before confirming.",x:0,y:330,next:"close"},
    {id:"info",kind:"knowledge",text:"Answer from the business details and offer a callback.",x:310,y:330,next:"callback"},
    {id:"callback",kind:"followup",text:"You can schedule a follow-up in the review form.",x:310,y:490,next:"close"},
    {id:"close",kind:"end",text:"Thank you for getting in touch. Have a good day!",x:155,y:650},
  ];
}

export function matchesKeywords(list:string,message:string){
  const normal=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();
  const words=" "+normal(message)+" ";
  return keywords(list).some(k=>normal(k) && words.includes(" "+normal(k)+" "));
}

// One caller turn follows all consecutive checks and reaches exactly one reply.
export function advance(flow:Flow,previous:string,question:string){
  const from=flow.find(n=>n.id===previous);
  if(!from || from.kind==="condition" || from.kind==="end") return null;
  let key=from.next;
  const path:string[]=[];
  const checks:string[]=[];
  for(let i=0;i<flow.length;i++){
    const n=flow.find(node=>node.id===key);
    if(!n || n.kind==="start") return null;
    path.push(n.id);
    if(n.kind!=="condition") return {node:n,path,checks};
    const yes=matchesKeywords(n.text,question);
    checks.push(yes?"Match":"Otherwise");
    key=yes?n.next:n.otherwise;
  }
  return null;
}

export function suggestedAction(flow:Flow|undefined,questions:string[]){
  if(!flow)return;
  let previous="start";
  let suggestion:ActionKind|undefined;
  for(const question of questions){
    const turn=advance(flow,previous,question);
    if(!turn)break;
    previous=turn.node.id;
    if(isAction(turn.node.kind))suggestion=turn.node.kind;
  }
  return suggestion;
}

export function describeTurn(flow:Flow,previous:string,question:string){
  const turn=advance(flow,previous,question);
  if(!turn) return "";
  const {node}=turn;
  return labels[node.kind]+": "+node.text;
}
