import {z} from "zod";

export const historyPath="/api/agents/history";
export const channels={voice:"Voice",local:"Free simulation",chat:"Sarvam chat"};
export const outcomes={completed:"Completed",failed:"Failed",cancelled:"Cancelled",limit:"Time limit"};
export const sessionSchema=z.object({
  id:z.uuid(),agentId:z.uuid().optional(),name:z.string().trim().min(1).max(60),
  language:z.enum(["en-IN","hi-IN"]),channel:z.enum(["voice","local","chat"]),
  started:z.iso.datetime(),seconds:z.number().int().min(0).max(300),
  outcome:z.enum(["completed","failed","cancelled","limit"]),
  transcript:z.array(z.object({speaker:z.enum(["You","Assistant"]),text:z.string().max(32000)})).max(1000).nullable(),
  recordConsent:z.boolean(),
});
export type SessionData=z.infer<typeof sessionSchema>;
export type TranscriptLine=NonNullable<SessionData["transcript"]>[number];
export type Entry=Omit<SessionData,"transcript"|"recordConsent">&{
  recorded:boolean; messages:number|null; actions:string[];sarvam:number|null;livekit:number|null;
};
export async function saveSession(data:SessionData,audio?:Blob){
  const form=new FormData();
  form.append("session",JSON.stringify(data));
  if(audio)form.append("audio",audio,"call");
  const response=await fetch(historyPath,{method:"POST",body:form});
  if(!response.ok)throw Error("History could not be saved.");
}
