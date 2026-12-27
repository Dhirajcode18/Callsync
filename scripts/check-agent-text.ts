import assert from "node:assert/strict";
import { simulate } from "../src/lib/agent-simulation";
import { askSarvam, paidChat } from "../src/lib/agent-text";
import type { VoiceProfile } from "../src/lib/voice-profile";

const profile:VoiceProfile = {
  name:"Aarohi", business:"Example Clinic", industry:"Clinic", language:"en-IN",
  opening:"Welcome to the clinic.", voice:"simran", goal:"Answer questions",
  facts:"WORKING HOURS\nMonday to Saturday: 10 AM to 8 PM\nSunday: 10 AM to 2 PM\n\nSERVICES AND PRICING\nGeneral Consultation: INR 500\n\nQ. Is parking available?\nA. Yes, free parking is available.",
  steps:["Ask for a preferred day."],
};
async function check(){
  assert.match(simulate(profile,"What is your name?"),/Aarohi/);
  assert.match(simulate(profile,"Are you open on Sundays?"),/10 AM to 2 PM/);
  assert.match(simulate(profile,"How much is a consultation?"),/INR 500/);
  assert.match(simulate(profile,"Is parking available?"),/^Yes, free parking/);
  assert.match(simulate(profile,"What insurance is accepted?"),/need to confirm/);
  assert.match(simulate({...profile,facts:"Open on Sundays from 10 am to 5 pm. Services include styling."},"What services do you offer?"),/^Services/);
  const payload={profile,message:"Is parking free?", history:[{question:"Hi",answer:"Hello"}]};
  assert(!paidChat.safeParse(payload).success);
  assert(!paidChat.safeParse({...payload,confirmPaidMessage:false}).success);
  assert(!paidChat.safeParse({...payload,confirmPaidMessage:true,history:Array(5).fill(payload.history[0])}).success);
  const input=paidChat.parse({...payload,confirmPaidMessage:true});
  let calls=0;
  const result=await askSarvam(input,"offline-test",async (_url,options)=>{
    calls++;
    const body=JSON.parse(String(options?.body));
    assert.equal(body.max_tokens,180);
    assert.deepEqual(body.messages.map((m:{role:string})=>m.role),["system","user","assistant","user"]);
    assert.match(body.messages[0].content,/Aarohi/);
    assert.equal(body.messages.at(-1).content,payload.message);
    return Response.json({choices:[{message:{content:"Yes."}}]});
  });
  assert.equal(result.answer,"Yes.");
  const failure=await askSarvam(input,"offline-test",async ()=>{
    calls++;
    return new Response(null,{status:429});
  });
  assert.match(failure.error || "",/limiting/);
  assert.equal(calls,2);
  console.log("Local answers, consent, context limits, mock reply and no-retry checks passed.");
}
void check();
