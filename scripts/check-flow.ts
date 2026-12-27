import {bookingFlow,inboundCallFlow,suggestedAction} from "../src/lib/conversation-flow";
import {extractCustomer} from "../src/lib/agent-actions";
import assert from "node:assert/strict";
import {advance,exampleFlow,flowSchema,linearFlow,matchesKeywords} from "../src/lib/conversation-flow";
import {askSarvam,paidChat} from "../src/lib/agent-text";
import {voiceProfile} from "../src/lib/voice-profile";

async function run(){
  const incoming=flowSchema.parse(inboundCallFlow());
  assert.deepEqual(advance(incoming,"start","I need a person")?.path,["staff","help"]);
  assert.deepEqual(advance(incoming,"start","Please call me back")?.path,["staff","callback","time"]);
  assert.deepEqual(advance(incoming,"start","वापस कॉल करें")?.path,["staff","callback","time"]);
  assert.deepEqual(advance(incoming,"start","What are your hours?")?.path,["staff","callback","answer"]);
  assert.equal(suggestedAction(incoming,["Please call back","Friday at 4","Correct"]),"followup");
  assert.equal(suggestedAction(incoming,["I want a manager","Billing"]),"handoff");
  assert.equal(advance(incoming,"review","Correct")?.node.kind,"end");
  const booking=flowSchema.parse(bookingFlow());
  assert.equal(suggestedAction(booking,["I'd like to book an appointment.","Thanks"]),"book");
  assert.equal(suggestedAction(booking,["What services do you offer?","Please call me"]),"followup");
  assert.equal(extractCustomer(["My name is Maya Singh and my phone is 9000000000"]).name,"Maya Singh");
  assert.equal(extractCustomer(["I am looking for an appointment"]).name,"");
  const flow=exampleFlow(true);
  const base={name:"Aarohi",business:"Clinic",industry:"Clinic",language:"en-IN",opening:"",steps:["Legacy"],voice:"simran",facts:"",goal:"Assist"};
  assert(voiceProfile.safeParse(base).success);
  assert(voiceProfile.safeParse({...base,flow}).success);
  assert(flowSchema.safeParse(linearFlow(base.steps)).success);
  assert.equal(advance(flow,"start","BOOK an appointment!")?.node.id,"ask");
  assert.equal(advance(flow,"ask","Dental")?.node.id,"date");
  assert.equal(advance(flow,"date","Monday")?.node.id,"end");
  assert.equal(advance(flow,"end","Hi"),null);
  assert.deepEqual(advance(flow,"start","Hours?")?.path,["intent","info"]);
  assert.equal(advance(flow,"start","अपॉइंटमेंट चाहिए")?.node.id,"ask");
  assert(matchesKeywords("check in, book","Check-in now"));
  assert(!matchesKeywords("book","bookkeeping"));
  for(const mutation of [{next:"intent"},{next:"absent"},{otherwise:"ask"},{otherwise:undefined},{text:" , "}]){
    assert(!flowSchema.safeParse(flow.map(n=>n.kind==="condition"?{...n,...mutation}:n)).success);
  }
  assert(!flowSchema.safeParse([...flow,{...flow[5],id:"unreachable"}]).success);
  const request={confirmPaidMessage:true,profile:{...base,flow},history:[],message:"I need an appointment"};
  assert(!paidChat.safeParse({...request,previous:"end"}).success);
  await askSarvam(paidChat.parse(request),"offline",async (_,options)=>{
    const prompt=JSON.parse(String(options?.body)).messages[0].content;
    assert.match(prompt,/Which department/);
    assert.doesNotMatch(prompt,/Legacy|Answer the question using/);
    return Response.json({choices:[{message:{content:"Which department?"}}]});
  });
  console.log("Flow validation, branches, legacy steps, Hindi, completion and mock chat passed.");
}
void run();
