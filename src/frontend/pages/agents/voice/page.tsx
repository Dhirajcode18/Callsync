"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, AudioLines, Copy, Mic, Pencil, Plus, Search, Check, MessageSquareText, GitBranch } from "lucide-react";
import type { StudioAgent, VoiceProfile } from "@/lib/voice-profile";
import Setup, { initialAgent, sample } from "./Setup";
import { Link } from "react-router-dom";
import TestCall from "./TestCall";
import ShareDemo from "./ShareDemo";
import TextPlayground from "./TextPlayground";
import Knowledge from "./Knowledge";
import { inboundCallFlow, labels } from "@/lib/conversation-flow";

type Screen = "list" | "edit" | "review" | "published" | "sample" | "knowledge";
const endpoint = "/api/agents/voice/profile";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50";
const secondary = "inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800";

function status(agent:StudioAgent) {
  if (!agent.published) return "Draft";
  return JSON.stringify(agent.published) === JSON.stringify(agent.profile) ? "Published" : "Unpublished edits";
}

export default function Studio() {
  const [agents,setAgents] = useState<StudioAgent[]>([]);
  const [business,setBusiness] = useState("");
  const [loading,setLoading] = useState(true);
  const [screen,setScreen] = useState<Screen>("list");
  const [selected,setSelected] = useState<StudioAgent>();
  const [initial,setInitial] = useState<VoiceProfile>();
  const [query,setQuery] = useState("");
  const [error,setError] = useState("");
  const [saving,setSaving] = useState(false);
  const [busy,setBusy] = useState(false);
  const [voice,setVoice] = useState(false);
  const [openFlow,setOpenFlow] = useState(false);
  const [notice,setNotice] = useState("");
  const [voiceIssue,setVoiceIssue] = useState("Checking voice access…");

  useEffect(()=>{
    const controller = new AbortController();
    fetch(endpoint,{signal:controller.signal}).then(async response=>{
      const data=await response.json();
      if(!response.ok) throw new Error();
      setAgents(data.agents);
      setBusiness(data.business==="Voice Test Workspace" ? "" : data.business.slice(0,60));
      setLoading(false);
    }).catch(()=>{if(!controller.signal.aborted) setError("Unable to load Agent Studio.");});
    return ()=>controller.abort();
  },[]);

  useEffect(()=>{
    if(!voice || screen==="list" || screen==="edit") return;
    let active=true;
    async function check(){
      try {
        const res=await fetch("/api/agents/voice/status",{cache:"no-store"});
        const data=await res.json();
        if(active) setVoiceIssue(!res.ok || data.ready===false ? data.reason || "The LiveKit voice worker is offline." : "");
      } catch { if(active) setVoiceIssue("Could not check the voice worker. Retrying…"); }
    }
    void check();
    const id=setInterval(check,15000);
    return ()=>{active=false; clearInterval(id);};
  },[screen,voice]);

  function open(next:Screen, agent?:StudioAgent, copy?:VoiceProfile) {
    setOpenFlow(false);
    setVoice(false);
    setSelected(agent);
    setInitial(copy || agent?.profile || initialAgent(business));
    setNotice("");
    setError("");
    setScreen(next);
  }

  async function save(profile:VoiceProfile,action:"save"|"publish"|"unpublish"="save"){
    setSaving(true);
    setError("");
    try {
      const response=await fetch(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({profile,action:selected?action:"create",id:selected?.id,revision:selected?.revision})});
      const result=await response.json();
      if(!response.ok){setError(result.error);return;}
      const agent:StudioAgent=result.agent;
      setAgents(prev=>[agent,...prev.filter(a=>a.id!==agent.id)]);
      setQuery("");
      open("review",agent);
      if (action==="save" && agent.profile.flow) setVoice(true);
      setNotice(action==="publish"?"Published for browser use.":action==="unpublish"?"Published version removed. Your draft is safe.":"Draft saved. Preview it without using credits.");
    } catch {setError("Could not save your agent. Please try again.");}
    finally {setSaving(false);}
  }

  if(loading) return <div role="status" className="p-6">{error ? <>{error} <button className="underline" onClick={()=>location.reload()}>Retry</button></> : "Loading Agent Studio…"}</div>;
  const visible=agents.filter(a=>[a.profile.name,a.profile.business,a.profile.industry].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const agent=selected && screen!=="sample"?{id:selected.id,revision:selected.revision,published:screen==="published"}:undefined;
  const version=screen==="sample"?sample:screen==="published"?selected?.published:selected?.profile;
  const locked=busy || saving;
  if(screen==="knowledge") return <main className="mx-auto max-w-4xl space-y-5">
    <button className={secondary} onClick={()=>open("list")}><ArrowLeft size={16}/> My agents</button>
    <h1 className="text-2xl font-semibold">Knowledge base</h1>
    <Knowledge/>
  </main>;
  return <main className="mx-auto max-w-6xl space-y-6 pb-16">
    {screen==="list" ? <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-1 text-xs font-bold uppercase tracking-widest text-indigo-500">Agent Studio</p>
          <h1 className="text-3xl font-semibold tracking-tight">My agents</h1>
          <p className="mt-1 text-sm text-zinc-500">Build a receptionist and rehearse customer conversations in your browser.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className={secondary} to="/agents/history">Call history</Link>
          <Link className={secondary} to="/crm/appointments">Appointments</Link>
          <button className={secondary} onClick={()=>open("knowledge")}>Knowledge library</button>
          <button className={primary} onClick={()=>{
            open("edit",undefined,{...initialAgent(business),name:"Call receptionist",
              goal:"Answer incoming questions, identify callback requests and route requests for staff review.",
              flow:inboundCallFlow()});
            setOpenFlow(true);
          }}><GitBranch size={16}/> Build call flow</button>
          {agents.length>0 && <button className={primary} onClick={()=>open("edit")}><Plus size={17}/> Create agent</button>}
        </div>
      </header>
      {!agents.length ? <section className="grid gap-8 rounded-3xl bg-zinc-950 p-7 text-white sm:p-10 lg:grid-cols-2">
        <div className="self-center">
          <div className="mb-6 inline-flex rounded-2xl bg-indigo-500/20 p-3 text-indigo-300"><AudioLines size={32}/></div>
          <h2 className="text-2xl font-semibold">Create your first voice agent</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-zinc-300">Start with a template, add your services and choose a voice. You can save and preview everything before paying for a call.</p>
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <button className={primary} onClick={()=>open("edit")}><Plus size={17}/> Create agent</button>
            <button className="text-sm font-medium text-indigo-200" onClick={()=>open("sample")}>Explore a sample →</button>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-indigo-200">Example · Salon receptionist</p>
          <div className="flex items-center gap-2"><AudioLines size={18}/> Willow Salon</div>
          <p className="mt-2 mr-5 rounded-2xl rounded-tl-sm bg-white/10 p-4 text-sm">Welcome to Willow Salon. How can I help you today?</p>
          <p className="mt-4 ml-auto w-fit rounded-2xl rounded-tr-sm bg-indigo-600 p-4 text-sm">Are you open on Sundays?</p>
          <p className="mt-4 mr-5 rounded-2xl rounded-tl-sm bg-white/10 p-4 text-sm">Yes, from 10 am to 5 pm. Which service are you interested in?</p>
        </div>
      </section> : <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-700"><Search size={16}/>
            <input aria-label="Search agents" className="min-w-0 bg-transparent text-sm outline-none" placeholder="Search agents or businesses" value={query} onChange={e=>setQuery(e.target.value)}/>
          </label>
          <button className="text-sm text-indigo-600 dark:text-indigo-300" onClick={()=>open("sample")}>Explore a sample →</button>
        </div>
        {!visible.length && <p>No agents match that search. <button className="underline" onClick={()=>setQuery("")}>Clear search</button></p>}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map(agent=>
          <article key={agent.id} className="flex min-w-0 flex-col rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <span className="rounded-xl bg-indigo-50 p-3 text-indigo-600"><AudioLines size={22}/></span>
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium dark:bg-zinc-800">{status(agent)}</span>
            </div>
            <h2 className="mt-4 break-words text-lg font-semibold">{agent.profile.name}</h2>
            <p className="break-words text-sm text-zinc-500">{agent.profile.business} · {agent.profile.industry}</p>
            <p className="my-4 line-clamp-3 break-words text-sm">{agent.profile.goal}</p>
            <button className="mb-4 inline-flex items-center gap-2 self-start text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-300"
              onClick={()=>{open("edit",agent);setOpenFlow(true);}}>
              <GitBranch size={16}/> Flow builder{agent.profile.flow?" · "+agent.profile.flow.length+" blocks":""}
            </button>
            <p className="mt-auto text-xs text-zinc-500">{agent.profile.language==="hi-IN"?"Hindi":"English"} · <span className="capitalize">{agent.profile.voice}</span> · Updated {new Date(agent.updated_at).toLocaleDateString()}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button className={primary} onClick={()=>{open("review",agent);setVoice(true);}}><Mic size={15}/> Test call</button>
              <button className={secondary} onClick={()=>open("review",agent)}><MessageSquareText size={15}/> Text test</button>
              <button className={secondary} onClick={()=>open("edit",agent)}><Pencil size={14}/> Edit</button>
              <button className={secondary} title="Duplicate agent" aria-label={"Duplicate "+agent.profile.name} onClick={()=>open("edit",undefined,{...agent.profile,name:agent.profile.name.slice(0,53)+" (copy)"})}><Copy size={15}/></button>
            </div>
          </article>)}</div>
      </>}
      <p className="text-xs leading-5 text-zinc-500">Admins can enable a visitor demo link after publishing an agent.</p>
    </> : <>
      <button disabled={locked} className="inline-flex items-center gap-2 text-sm text-zinc-500 disabled:opacity-50" onClick={()=>{
        if(screen!=="edit" || window.confirm("Leave the editor and discard unsaved changes?")) open("list");
      }}><ArrowLeft size={16}/> My agents</button>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="flex items-center gap-2 text-sm text-emerald-600"><Check size={17}/>{notice}</p>}
      {screen==="edit" && initial ? <Setup initial={initial} editing={!!selected} saving={saving} onSave={save} openFlow={openFlow}/> :
        <>
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div><h1 className="text-2xl font-semibold">{screen==="sample"?"Sample receptionist":screen==="published"?"Published version":"Test & publish"}</h1>
              <p className="mt-1 text-sm text-zinc-500">Browser sessions only. Review and confirm before saving a CRM action.</p></div>
            <div className="flex flex-wrap gap-2">
              <button disabled={locked} className={secondary} onClick={()=>open("edit",selected,selected?.profile || sample)}>{selected?"Edit draft":"Use this sample"}</button>
              {selected?.published && <button disabled={locked} className={secondary} onClick={()=>open(screen==="published"?"review":"published",selected)}>{screen==="published"?"View draft":"View published"}</button>}
              {screen==="review" && selected && status(selected)!=="Published" && <button disabled={locked} className={primary} onClick={()=>save(selected.profile,"publish")}>{selected.published?"Publish updates":"Publish to studio"}</button>}
              {screen==="published" && selected && <button disabled={locked} className={secondary} onClick={()=>{if(window.confirm("Remove the published version and keep the draft?")) void save(selected.profile,"unpublish");}}>Unpublish</button>}
            </div>
          </header>
          {selected?.published && screen!=="sample" && <ShareDemo key={selected.id} id={selected.id}/>}
          {version && <details className="rounded-xl border border-zinc-200 p-4 text-sm dark:border-zinc-800"><summary className="cursor-pointer font-medium">Knowledge & conversation flow</summary>
            <p className="mt-3 text-xs">{version.sourceIds?.length || 0} linked sources</p>
            <p className="my-3 whitespace-pre-wrap break-words">{version.facts || "No additional notes."}</p>
            <ol className="list-decimal space-y-1 pl-5">{version.flow?version.flow.map(n=>
              <li key={n.id}>{labels[n.kind]} · {n.text || "Opening line"}
                {n.next && " → "+(version.flow!.findIndex(x=>x.id===n.next)+1)}
                {n.otherwise && " / Otherwise → "+(version.flow!.findIndex(x=>x.id===n.otherwise)+1)}</li>)
              :version.steps.map((s,i)=><li key={i}>{s}</li>)}</ol></details>}
          <div className="flex flex-wrap gap-2">
            <button disabled={locked} aria-pressed={!voice} className={voice?secondary:primary} onClick={()=>setVoice(false)}><MessageSquareText size={16}/> Text playground</button>
            <button disabled={locked} aria-pressed={voice} className={voice?primary:secondary} onClick={()=>setVoice(true)}><Mic size={16}/> Voice test · Paid</button>
          </div>
          {version && <div hidden={voice}><TextPlayground agent={agent} key={screen} profile={version} busy={!voice && busy} setBusy={setBusy}/></div>}
          {voice && voiceIssue && !busy && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{voiceIssue}</p>}
          {voice && <TestCall agent={agent} key={screen} profile={version || undefined} busy={busy} setBusy={setBusy} offline={!!voiceIssue}/>}
        </>}
    </>}
  </main>;
}
