"use client";

import Knowledge from "./Knowledge";
import FlowBuilder from "./FlowBuilder";
import { bookingFlow, exampleFlow, flowError, inboundCallFlow, linearFlow } from "@/lib/conversation-flow";
import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, AudioLines, Check, Plus, X } from "lucide-react";
import { greeting, voiceProfile, type VoiceProfile } from "@/lib/voice-profile";

const templates = {
  General: ["Answer questions about services and help the caller choose a next step.", "Ask what the caller needs.", "Explain the relevant service.", "Ask if they need more information."],
  Clinic: ["Help with appointment enquiries. Avoid medical advice.", "Ask which department they need.", "Ask for a preferred day.", "Explain that staff must confirm availability."],
  "Real estate": ["Help a property seeker narrow their search.", "Ask whether they want to rent or buy.", "Ask for a preferred area.", "Ask about budget and summarise their preferences."],
  Education: ["Explain course options and admissions.", "Ask which course interests them.", "Explain eligibility and fees.", "Describe the next application step."],
  Salon: ["Explain services and help with appointment requests.", "Ask which service interests them.", "Explain the price and opening hours.", "Ask when they would like to visit."],
};

export function initialAgent(business:string):VoiceProfile {
  return {name:"Receptionist", business, language:"en-IN", voice:"shubh", opening:"",
    industry:"General", facts:"", goal:templates.General[0],steps:templates.General.slice(1)};
}

export const sample:VoiceProfile = {
  ...initialAgent("Willow Salon"), industry:"Salon", goal:templates.Salon[0], steps:templates.Salon.slice(1),
  facts:"Open on Sundays from 10 am to 5 pm. Services include haircuts and styling.",
  opening:"Welcome to Willow Salon. How can I help you today?",
};

const sections=["Business details","Agent instructions","Voice & language","Knowledge base","Conversation flow","Test & publish"];
const field="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-950";
const chip="rounded-lg border border-zinc-200 px-3 py-2 text-sm aria-pressed:border-indigo-600 aria-pressed:bg-indigo-600 aria-pressed:text-white dark:border-zinc-700";
const hint="text-sm font-normal leading-6 text-zinc-500 dark:text-zinc-400";

export default function Setup({initial,editing,saving,onSave,openFlow=false}:{
  initial:VoiceProfile; editing:boolean; saving:boolean; onSave:(draft:VoiceProfile)=>void; openFlow?:boolean;
}) {
  const [draft,setDraft]=useState(initial);
  const [index,setIndex]=useState(openFlow?4:0);
  const [issue,setIssue]=useState("");

  const [templateChanged,setTemplateChanged]=useState(false);
  const valid=voiceProfile.safeParse(draft);
  const bytes=new TextEncoder().encode(JSON.stringify({language:draft.language,profile:{...draft,flow:undefined},greeting:greeting(draft)})).length;

  function update(change:Partial<VoiceProfile>) {
    setIssue("");
    setDraft(previous=>({...previous,...change}));
  }

  function moveTo(next:number) {
    if(next>index && !valid.success && !(next<=4 && voiceProfile.safeParse({...draft,flow:undefined}).success)){
      setIssue((draft.flow && flowError(draft.flow)) || "Fill in the agent name, business and goal. Remove or complete any blank conversation steps.");
      return;
    }
    setIssue("");
    setIndex(next);
  }

  function selectIndustry(industry:VoiceProfile["industry"]){
    if(draft.industry===industry) return;
    if((draft.flow || draft.goal!==templates[draft.industry][0] || JSON.stringify(draft.steps)!==JSON.stringify(templates[draft.industry].slice(1)))
      && !window.confirm("Replace your instructions and conversation steps with this template?")) return;
    update({industry,goal:templates[industry][0],steps:templates[industry].slice(1),flow:undefined});
    setTemplateChanged(true);
  }

  function moveStep(i:number,delta:number){
    const steps=[...draft.steps];
    [steps[i],steps[i+delta]]=[steps[i+delta],steps[i]];
    update({steps});
  }

  return <div className="space-y-5">
    <header><h1 className="text-2xl font-semibold">{editing?"Edit agent":"Create agent"}</h1>
      <p className={hint}>Setup and text previews use no voice credits.</p></header>
    <div className={"grid min-w-0 grid-cols-1 items-start gap-5 "+(index===4?"":"lg:grid-cols-[220px_minmax(0,1fr)]")}>
      <nav aria-label="Agent setup" className={"flex gap-1 overflow-auto "+(index===4?"":"lg:flex-col")}>
        {sections.map((label,i)=><button key={label} type="button" disabled={saving}
          aria-current={i===index?"step":undefined} onClick={()=>moveTo(i)}
          className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium aria-[current=step]:bg-indigo-100 aria-[current=step]:text-indigo-800">
          <span className="flex size-6 items-center justify-center rounded-full border border-current text-xs">{i<index?<Check size={13}/>:i+1}</span>{label}
        </button>)}
      </nav>
      <fieldset disabled={saving} className="min-w-0 space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 text-sm font-medium sm:p-7 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold">{sections[index]}</h2>
        {index===0 && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>Agent name<input className={field} maxLength={60} value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
            <label>Business name<input className={field} placeholder="e.g. Willow Salon" maxLength={60} value={draft.business} onChange={e=>update({business:e.target.value})}/></label>
          </div>
          <p>Choose an industry template</p>
          <div className="flex flex-wrap gap-2">{voiceProfile.shape.industry.options.map(industry=>
            <button key={industry} className={chip} aria-pressed={draft.industry===industry} onClick={()=>selectIndustry(industry)}>{industry}</button>)}</div>
          <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800">
            <p>{draft.goal}</p><p className={hint}>{templateChanged?"Applied the template. ":""}You can customise the goal and conversation steps next.</p>
          </div>
        </>}
        {index===1 && <>
          <label className="block">What should the agent help with?
            <textarea className={field} rows={5} maxLength={180} value={draft.goal} onChange={e=>update({goal:e.target.value})}/></label>
          <p className={hint}>Describe the outcome and tone. Use action blocks to review bookings or CRM changes before saving.</p>
        </>}
        {index===2 && <>
          <label className="block">Conversation language<select className={field} value={draft.language} onChange={e=>update({language:e.target.value as VoiceProfile["language"]})}>
            <option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी · Hindi</option></select></label>
          <div><p className="mb-2">Voice</p>
            <div className="flex flex-wrap gap-2">{voiceProfile.shape.voice.options.map(voice=>
              <button key={voice} className={chip+" inline-flex items-center gap-2 capitalize"} aria-pressed={voice===draft.voice} onClick={()=>update({voice})}><AudioLines size={16}/>{voice}</button>)}</div>
          </div>
          <label className="block">Opening line
            <textarea className={field} rows={3} maxLength={160} value={draft.opening} placeholder={greeting({...draft,opening:""})} onChange={e=>update({opening:e.target.value})}/></label>
          <p className={hint}>Leave blank for an automatic greeting. Write custom greetings in your selected language.</p>
        </>}
        {index===3 && <>
          <Knowledge selected={draft.sourceIds} change={sourceIds=>update({sourceIds})}/>
          <label className="block">Quick notes for this agent
            <textarea rows={9} className={field} value={draft.facts} maxLength={1800} placeholder="Q. When are you open?&#10;A. Monday to Saturday, 9 am to 6 pm." onChange={e=>update({facts:e.target.value})}/></label>
          <p className={hint}>{draft.facts.length}/1,800 characters · Optional. Exclude private or sensitive data.</p>
        </>}
        {index===4 && draft.flow && <div className="grid gap-3 sm:grid-cols-2">
          <label>Agent name<input className={field} maxLength={60} value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
          <label>Business name<input className={field} maxLength={60} value={draft.business} onChange={e=>update({business:e.target.value})}/></label>
        </div>}
        {index===4 && draft.flow && <FlowBuilder flow={draft.flow} opening={greeting(draft)}
          customOpening={draft.opening} onOpening={opening=>update({opening})}
          clinic={draft.industry==="Clinic"} onChange={flow=>update({flow})}
          onExit={()=>{if(window.confirm("Discard the visual flow and restore the original steps?")) update({flow:undefined});}}/>}
        {index===4 && !draft.flow && <>
          <div className="space-y-3 rounded-xl bg-indigo-50 p-5 dark:bg-indigo-950/40">
            <h3 className="font-semibold">Visual flow builder</h3>
            <p className={hint}>Route customers to different replies based on their words. You can test each branch without using credits.</p>
            <div className="flex flex-wrap gap-2">
              <button className={chip} onClick={()=>update({flow:inboundCallFlow()})}>Incoming call flow</button>
              <button className={chip} onClick={()=>update({flow:bookingFlow()})}>Use CRM booking flow</button>
            <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white" onClick={()=>update({flow:exampleFlow(draft.industry==="Clinic")})}>Try appointment & FAQ branches</button>
              <button className={chip} onClick={()=>update({flow:linearFlow(draft.steps)})}>Convert my steps</button>
            </div>
          </div>
          <p className={hint}>After the opening line, the agent uses these prompts in order and skips questions already answered. Add up to six steps.</p>
          <ol className="space-y-3">{draft.steps.map((step,i)=><li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
            <span className="text-xs text-zinc-500">{i+1}</span>
            <textarea aria-label={"Step "+(i+1)} rows={2} className="min-w-32 flex-1 resize-none bg-transparent p-1 font-normal" value={step} maxLength={120}
              onChange={e=>update({steps:draft.steps.map((s,n)=>n===i?e.target.value:s)})}/>
            <div className="flex gap-2">
              <button aria-label="Move up" className="disabled:opacity-25" disabled={i===0} onClick={()=>moveStep(i,-1)}><ArrowUp size={17}/></button>
              <button aria-label="Move down" className="disabled:opacity-25" disabled={i===draft.steps.length-1} onClick={()=>moveStep(i,1)}><ArrowDown size={17}/></button>
              <button aria-label="Remove step" onClick={()=>update({steps:draft.steps.filter((_,n)=>n!==i)})}><X size={17}/></button>
            </div>
          </li>)}</ol>
          {draft.steps.length<6 && <button className={chip+" inline-flex items-center gap-1"} onClick={()=>update({steps:[...draft.steps,""]})}><Plus size={16}/> Add step</button>}
        </>}
        {index===5 && <>
          <div className="space-y-3 rounded-xl bg-zinc-950 p-6 text-white">
            <p className="text-xs uppercase tracking-wider text-indigo-200">{draft.name} · {draft.voice} · {draft.language}</p>
            <p className="break-words text-xl">“{greeting(draft)}”</p>
          </div>
          <p>{draft.business} · {draft.industry}</p><p className={hint}>{draft.goal}</p>
          <p>{draft.sourceIds?.length || 0} linked sources · {draft.facts.length} note characters · {draft.flow?draft.flow.length+" flow blocks":draft.steps.length+" conversation steps"}</p>
          <p className={hint}>Save to open the browser preview. You can publish a private version without starting a paid call.</p>
        </>}
        {bytes>3500 && <p role="alert" className="text-amber-700">Shorten the business details or prompts by {bytes-3500} bytes to fit a voice session.</p>}
        {issue && <p role="alert" className="text-rose-600">{issue}</p>}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <button disabled={!index} className="disabled:opacity-30" onClick={()=>moveTo(index-1)}>Back</button>
          <div className="flex flex-wrap items-center gap-4">
            <button disabled={!valid.success || bytes>3500} className={(index===5?"rounded-xl bg-indigo-600 px-4 py-3 text-white":"text-indigo-600 dark:text-indigo-300")+" disabled:opacity-40"}
              onClick={()=>{if(valid.success) onSave(valid.data);}}>{saving?"Saving…":index===5?"Save & preview":"Save draft"}</button>
            {index<5 && <button className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-white" onClick={()=>moveTo(index+1)}>Continue <ArrowRight size={16}/></button>}
          </div>
        </footer>
      </fieldset>
    </div>
  </div>;
}
