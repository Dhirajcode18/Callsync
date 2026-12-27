"use client";

import { useEffect, useRef, useState } from "react";
import { Download, RotateCcw, SendHorizontal, MessageSquareText } from "lucide-react";
import { greeting, type VoiceProfile } from "@/lib/voice-profile";
import { simulate } from "@/lib/agent-simulation";
import type { Match } from "@/lib/knowledge";
import ActionPanel from "./ActionPanel";
import { Link } from "react-router-dom";
import {saveSession} from "@/lib/agent-history";
import { isAction, type AgentRef } from "@/lib/agent-actions";
import { advance, labels } from "@/lib/conversation-flow";

type Turn = { question:string; answer:string; sources?:string[]; route?:ReturnType<typeof advance> };
type Mode = "local" | "paid";

export default function TextPlayground({agent, profile, busy, setBusy}:{
  agent?:AgentRef;
  profile:VoiceProfile; busy:boolean; setBusy:(busy:boolean)=>void;
}) {
  const [mode,setMode]=useState<Mode>("local");
  const [resetCount,setResetCount]=useState(0);
  const [snapshots,setSnapshots]=useState<Partial<Record<Mode,{count:number;id:string}>>>({});
  const [saving,setSaving]=useState(false);
  const [chats,setChats]=useState<Record<Mode,Turn[]>>({local:[],paid:[]});
  const [draft,setDraft]=useState("");
  const [pending,setPending]=useState("");
  const [error,setError]=useState("");
  const sending=useRef(false);
  const log=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const paid=mode==="paid";
  const turns=chats[mode];
  const previous=turns.at(-1)?.route?.node;
  const actionIndex=turns.map(t=>isAction(t.route?.node.kind??"")).lastIndexOf(true);
  const action=turns[actionIndex]?.route?.node.kind;
  const finished=previous?.kind==="end";
  const route=(question:string)=>profile.flow?advance(profile.flow,previous?.id??"start",question):null;
  const hello=greeting(profile);
  const snapshot=snapshots[mode];
  const historyId=snapshot?.count===turns.length?snapshot.id:undefined;
  async function saveChat(){
    if(busy || saving || !turns.length)return;
    if(!window.confirm("Save this transcript to your private history? This creates a snapshot of the messages so far."))return;
    setSaving(true);setBusy(true);setError("");
    try{
      const id=crypto.randomUUID();
      await saveSession({id,name:profile.name,agentId:agent?.id,channel:paid?"chat":"local",language:profile.language,
        started:new Date().toISOString(),seconds:0,outcome:"completed",recordConsent:false,
        transcript:[{speaker:"Assistant",text:hello},...turns.flatMap(t=>[
          {speaker:"You" as const,text:t.question},{speaker:"Assistant" as const,text:t.answer}])]});
      setSnapshots(prev=>({...prev,[mode]:{id,count:turns.length}}));
    }catch{setError("Could not save the transcript. Try again.");}
    finally{setSaving(false);setBusy(false);}
  }
  const suggestions=profile.language==="hi-IN"
    ? ["आपका नाम क्या है?", "आपका पता क्या है?", "रविवार को खुलते हैं?"]
    : [profile.flow?.some(n=>n.kind==="book")?"I'd like to book an appointment.":"What is your name?", "Are you open on Sundays?", profile.industry==="Clinic"?"How much is a consultation?":"What services do you offer?"];

  useEffect(()=>{
    const box=log.current;
    if(box) box.scrollTop=box.scrollHeight;
  },[turns,busy,mode]);

  function append(question:string,answer:string,sources?:string[]) {
    const turn={question,answer,sources,route:route(question)};
    setChats(previous=>({...previous,[mode]:[...previous[mode],turn]}));
    setDraft("");
  }

  async function submit() {
    const question=draft.trim();
    if(!question || pending || sending.current || finished) return;
    const node=route(question)?.node;
    setError("");
    if(paid) setPending(question);
    else if(node && node.kind!=="knowledge") append(question,node.text);
    else if(profile.sourceIds?.length){
      sending.current=true;
      setBusy(true);
      try{
        const res=await fetch("/api/knowledge",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({action:"search",ids:profile.sourceIds,question})});
        if(!res.ok) throw Error();
        const matches:Match[]=(await res.json()).matches;
        const first=matches[0];
        const answer=first?.kind==="faq"?first.content.replace(/^[^?]+\?\s*/,""):first?.content;
        append(question,answer || simulate(profile,question),first?[first.title]:[]);
      } catch {setError("Could not search your saved sources. Please retry.");}
      finally{sending.current=false;setBusy(false);}
    } else append(question,simulate(profile,question));
  }

  async function confirmMessage(){
    if(!paid || !pending || sending.current) return;
    sending.current=true;
    setBusy(true);
    setPending("");
    try {
      const res=await fetch("/api/agents/chat",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({profile,history:turns.slice(-4).map(({question,answer})=>({question,answer})),
          previous:previous?.id??"start",message:pending,confirmPaidMessage:true}),
      });
      const data=await res.json();
      if(!res.ok || !data.answer) setError(data.error || "No reply. Check your usage before retrying.");
      else append(pending,data.answer,data.sources);
    } catch {
      setError("Connection interrupted. This may have used credits. No automatic retry was made.");
    } finally {
      sending.current=false;
      setBusy(false);
    }
  }

  function download(){
    const lines=[profile.name+" — "+profile.business,paid?"Sarvam chat":"Local simulation",hello,
      ...turns.flatMap(t=>["You — "+t.question,profile.name+" — "+t.answer])];
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([lines.join("\n\n")],{type:"text/plain;charset=utf-8"}));
    link.download="agent-"+mode+"-chat.txt";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }

  return <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
    <div className="min-w-0 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 p-4 dark:border-zinc-800">
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-xl bg-indigo-100 p-3 text-indigo-700"><MessageSquareText size={19}/></span>
          <div className="min-w-0"><h2 className="break-words font-semibold">{profile.name}</h2>
            <p className="break-words text-xs text-zinc-500">{profile.business} · {profile.language==="hi-IN"?"Hindi":"English"}</p>
          </div>
        </div>
        <div className="flex gap-3 text-xs">
          {historyId?<Link className="text-indigo-600" to={"/agents/history?id="+historyId}>View saved chat</Link>:
            <button className="font-medium text-indigo-600 disabled:opacity-40" disabled={busy || !turns.length} onClick={saveChat}>{saving?"Saving…":"Save to history"}</button>}
          <button className="flex items-center gap-1 disabled:opacity-40" disabled={busy || !turns.length} onClick={download}><Download size={14}/> Download</button>
          <button className="flex items-center gap-1 disabled:opacity-40" disabled={busy || !turns.length} onClick={()=>{
            if(!window.confirm("Clear this conversation?")) return;
            setResetCount(count=>count+1);
            setSnapshots(prev=>({...prev,[mode]:undefined}));
            setChats(previous=>({...previous,[mode]:[]}));setPending("");setDraft("");setError("");
          }}><RotateCcw size={14}/> Reset</button>
        </div>
      </header>
      <div className="flex flex-wrap gap-2 px-4 pt-4">
        {(["local","paid"] as const).map(option=><button key={option} disabled={busy} aria-pressed={mode===option}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium aria-pressed:border-indigo-600 aria-pressed:bg-indigo-600 aria-pressed:text-white dark:border-zinc-700"
          onClick={()=>{
            if(mode===option) return;
            setMode(option);setPending("");setDraft("");setError("");
          }}>{option==="local"?"Local simulation · Free":"Sarvam AI · Paid"}</button>)}
      </div>
      <p className={`px-4 pt-3 text-xs leading-5 ${paid?"text-amber-700 dark:text-amber-300":"text-emerald-700 dark:text-emerald-300"}`}>
        {paid?"Each confirmed message uses Sarvam credits. Your balance is unavailable.":profile.flow?"Free path preview · Shows block text directly. Knowledge blocks search your saved information.":"Local search · Matches linked sources and notes. No paid AI requests."}
      </p>
      <div ref={log} role="log" aria-label="Test conversation" className="h-80 space-y-4 overflow-y-auto p-4 text-sm leading-6">
        <p className="w-fit max-w-[90%] break-words rounded-2xl rounded-tl-sm bg-zinc-100 px-4 py-3 dark:bg-zinc-800">{hello}</p>
        {turns.map((turn,i)=><div className="space-y-4" key={i}>
          <p className="ml-auto w-fit max-w-[90%] break-words rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-3 text-white">{turn.question}</p>
          {turn.route && <p className="text-xs font-medium text-indigo-600 dark:text-indigo-300">{[...turn.route.checks,labels[turn.route.node.kind]].join(" → ")}</p>}
          <p className="w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-zinc-100 px-4 py-3 dark:bg-zinc-800">{turn.answer}</p>
          {!!turn.sources?.length && <p className="break-words text-xs text-indigo-600 dark:text-indigo-300">Retrieved from {turn.sources.join(" · ")}</p>}
        </div>)}
        {busy && <p role="status">{saving?"Saving privately…":paid?"Waiting for Sarvam…":"Searching your library…"}</p>}
      </div>
      <div className="space-y-3 border-t border-zinc-200 p-4 dark:border-zinc-800">
        {agent && <div hidden={!!pending}><ActionPanel historyId={historyId} key={[mode,resetCount,actionIndex].join("-")} agent={agent} disabled={busy || !!pending}
          lines={turns.map(turn=>turn.question)} suggested={action && isAction(action)?action:undefined}/></div>}
        {!pending && !busy && !turns.length && <div className="flex flex-wrap gap-2">{suggestions.map(text=>
          <button className="rounded-full border border-indigo-200 px-3 py-1.5 text-left text-xs text-indigo-700 dark:text-indigo-200" key={text}
            onClick={()=>{setDraft(text);input.current?.focus();}}>{text}</button>)}</div>}
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        {finished ? <p role="status" className="text-sm">Flow complete. Use Reset to try another path.</p> : pending ? <div className="space-y-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-950" role="alert">
          <strong>Use Sarvam credits for this message?</strong>
          <p className="break-words">“{pending}”</p>
          <p>This sends agent settings, notes, up to three matching excerpts, this question and up to four previous Sarvam exchanges. The reply is limited to 180 tokens. Charges depend on usage.</p>
          <div className="flex flex-wrap gap-4"><button onClick={confirmMessage} className="rounded-lg bg-amber-900 px-4 py-2 text-white">Send one paid message</button>
            <button onClick={()=>setPending("")}>Cancel</button></div>
        </div> : <form className="flex items-center gap-2" onSubmit={e=>{e.preventDefault();submit();}}>
          <input ref={input} disabled={busy} maxLength={500} aria-label="Test message" placeholder="Type a customer question…" value={draft}
            onChange={e=>setDraft(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-3 text-sm focus:ring-2 focus:ring-indigo-500 dark:border-zinc-700"/>
          <button disabled={busy || !draft.trim()} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white disabled:opacity-40">{paid?"Review message":"Send"}<SendHorizontal size={16}/></button>
        </form>}
        <p className="text-xs text-zinc-500">Use fictional details. Download before leaving this test. Chats are temporary.</p>
      </div>
    </div>
    <aside className="space-y-5 rounded-2xl border border-zinc-200 p-5 text-sm dark:border-zinc-800">
      <div><h3 className="font-semibold">Agent goal</h3><p className="mt-2 break-words leading-6 text-zinc-500 dark:text-zinc-400">{profile.goal}</p></div>
      {profile.flow && <div><h3 className="font-semibold">Path taken</h3>
        <ol className="mt-3 space-y-2 border-l-2 border-indigo-300 pl-3">
          {["start",...turns.flatMap(t=>t.route?.path??[])].map(id=>{
            const index=profile.flow!.findIndex(n=>n.id===id);
            const node=profile.flow![index];
            return <li key={id}><strong>{index+1}. {labels[node.kind]}</strong><p className="break-words text-xs text-zinc-500">{node.text || hello}</p></li>;
          })}
        </ol></div>}
      {!profile.flow && profile.steps.length>0 && <div><h3 className="font-semibold">Conversation checklist</h3>
        <p className="mt-1 text-xs text-zinc-500">Tick each step as you review it.</p>
        <div className="mt-3 space-y-3" key={mode}>{profile.steps.map((step,i)=>
          <label key={i} className="flex items-start gap-2"><input type="checkbox" className="mt-1 accent-indigo-600"/><span className="min-w-0 break-words">{step}</span></label>)}</div>
      </div>}
      <p className="text-xs leading-5 text-zinc-500">{paid?"Sarvam uses the instructions and flow. No speech or phone services are used.":"Local mode quotes matching lines in their original language. Use Sarvam to evaluate natural replies and the conversation flow."}</p>
    </aside>
  </section>;
}
