"use client";

import { Link } from "react-router-dom";
import {useEffect, useState} from "react";
import {PhoneIncoming} from "lucide-react";
import {sampleNumbers, type PhonePreview, type PhoneSetup} from "@/lib/sample-phone";

const endpoint = "/api/agents/sample-numbers";
const button = "rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50";
async function request<T>(body?: object): Promise<T> {
  const response = await fetch(endpoint, body ? {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
  } : {cache:"no-store"});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Could not load numbers.");
  return result;
}

function NumberCard({number, setup, refresh}: {
  number:string; setup:PhoneSetup; refresh:()=>Promise<void>;
}) {
  const route = setup.routes.find(item => item.number === number);
  const assigned = setup.agents.find(agent => agent.id === route?.agent_id);
  const [selection,setSelection] = useState(assigned?.id || "");
  const [preview,setPreview] = useState<PhonePreview>();
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [localVoice,setLocalVoice] = useState<SpeechSynthesisVoice>();
  const language = preview?.language;
  useEffect(() => {
    if (!language || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    function findVoice() {
      const voices = synth.getVoices().filter(voice => voice.localService);
      setLocalVoice(voices.find(voice => voice.lang === language) ||
        voices.find(voice => voice.lang.split("-")[0] === language?.split("-")[0]));
    }
    findVoice();
    synth.addEventListener("voiceschanged",findVoice);
    return () => { synth.removeEventListener("voiceschanged",findVoice); synth.cancel(); };
  },[language]);

  async function act(action:"assign"|"simulate"|"remove") {
    setBusy(true); setNotice(""); setPreview(undefined);
    try {
      if (action === "simulate") setPreview(await request<PhonePreview>({action,number}));
      else {
        await request({action,number,agentId:selection});
        await refresh();
        setNotice(action === "assign" ? "Assignment saved." : "Assignment removed.");
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Please try again.");
    } finally { setBusy(false); }
  }

  return <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
    <div className="flex items-start gap-3">
      <PhoneIncoming size={20} className="mt-1 text-indigo-600"/>
      <div><h2 className="text-lg font-semibold tabular-nums">{number}</h2>
        <p className="text-sm text-zinc-500">{assigned ? "Routes to "+assigned.name : route ? "Assigned agent is unpublished" : "Unassigned"}</p></div>
    </div>
    <label className="block text-sm">Published agent
      <select disabled={busy || !setup.agents.length} value={selection} onChange={event => {
        setSelection(event.target.value); setPreview(undefined); setNotice("");
      }} className="mt-1.5 block w-full rounded-lg border bg-transparent p-2 dark:bg-zinc-900">
        <option value="">Choose an agent</option>
        {setup.agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
      </select>
    </label>
    <div className="flex flex-wrap gap-2">
      <button className={button} disabled={busy || !selection || selection === assigned?.id} onClick={()=>act("assign")}>Save assignment</button>
      <button className={button+" border-indigo-600 bg-indigo-600 text-white"} disabled={busy || !assigned || selection !== assigned.id} onClick={()=>act("simulate")}>Simulate incoming call</button>
      {route && <button className="text-xs text-zinc-500 underline" disabled={busy} onClick={()=>act("remove")}>Unassign</button>}
    </div>
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {preview && <div role="status" className="space-y-2 rounded-xl bg-indigo-50 p-4 text-sm dark:bg-indigo-950">
      <p className="font-semibold">{preview.name} answered</p>
      <blockquote lang={preview.language}>{preview.greeting}</blockquote>
      {localVoice && <button className="text-xs font-medium underline" onClick={()=>{
        const speech = new SpeechSynthesisUtterance(preview.greeting);
        speech.voice = localVoice; speech.lang = preview.language;
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(speech);
      }}>Listen with device voice</button>}
    </div>}
  </section>;
}

export default function PhoneNumbers() {
  const [setup,setSetup] = useState<PhoneSetup>();
  const [error,setError] = useState("");
  async function refresh() {
    setSetup(await request<PhoneSetup>()); setError("");
  }
  useEffect(()=>{
    let active = true;
    request<PhoneSetup>().then(data=>{if(active)setSetup(data);}).catch(e=>{if(active)setError(e.message);});
    return ()=>{active=false;};
  },[]);
  return <main className="mx-auto max-w-6xl space-y-6">
    <header><h1 className="text-2xl font-semibold">Phone numbers</h1>
      <p className="mt-2 text-sm text-zinc-500">Assign a sample number and preview which agent answers. These numbers work only in this free simulator.</p></header>
    {error && <p role="alert">{error} <button className="underline" onClick={()=>refresh().catch(e=>setError(e.message))}>Retry</button></p>}
    {!setup && !error && <p role="status">Loading numbers…</p>}
    {setup && <>
      {!setup.agents.length && <p className="rounded-lg bg-indigo-50 p-4 text-sm dark:bg-indigo-950">Publish an agent to assign your first number. <Link className="font-semibold underline" to="/agents/voice">Open Agent Studio</Link></p>}
      <div className="grid items-start gap-4 lg:grid-cols-2">{sampleNumbers.map(number=>{
        const route = setup.routes.find(item=>item.number === number);
        return <NumberCard key={number+(route?.agent_id || "")+Boolean(route?.published)} number={number} setup={setup} refresh={refresh}/>;
      })}</div>
    </>}
  </main>;
}
