"use client";

import { Link } from "react-router-dom";
import {useEffect,useState} from "react";
import {ArrowLeft,Headphones,MessageSquareText,PhoneCall,Search,Trash2} from "lucide-react";
import {channels,outcomes,historyPath,type Entry,type TranscriptLine} from "@/lib/agent-history";

const panel="min-w-0 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";
const muted="text-xs leading-5 text-zinc-500 dark:text-zinc-400";
const field="min-w-0 rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";
const link="font-medium text-indigo-600 hover:underline dark:text-indigo-300";
const results:Record<string,string>={book:"Booked",lead:"Lead saved",followup:"Follow-up",handoff:"Staff ticket",cancelledBooking:"Booking cancelled"};
const duration=(s:number)=>Math.floor(s/60)+"m "+String(s%60).padStart(2,"0")+"s";
const when=(e:Entry)=>new Date(e.started).toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit",timeZone:"Asia/Kolkata"})+" IST";

async function load<T>(url:string,options?:RequestInit):Promise<T>{
  const response=await fetch(url,{cache:"no-store",...options});
  if(!response.ok)throw Error("Unable to access call history. Check your connection and sign in again.");
  return response.json();
}

function Details({entry:e,update,remove}:{entry:Entry;update:(item:Entry)=>void;remove:()=>void}){
  const url=historyPath+"?id="+e.id;
  const [lines,setLines]=useState<TranscriptLine[]|null>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    let active=true;
    load<{transcript:TranscriptLine[]|null}>(url).then(data=>{if(active)setLines(data.transcript);})
      .catch(()=>{if(active)setError("Could not retrieve the transcript. Refresh to retry.");});
    return ()=>{active=false;};
  },[url]);
  function download(){
    if(!lines)return;
    const file=new Blob([lines.map(l=>l.speaker+" — "+l.text).join("\n\n")],{type:"text/plain;charset=utf-8"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(file);a.download="transcript-"+e.id+".txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  return <section className={panel+" space-y-5 p-5"}>
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div><p className={muted}>{channels[e.channel]} · {e.language==="en-IN"?"English":"Hindi"}</p>
        <h2 className="break-words text-xl font-semibold">{e.name}</h2>
        <p className={muted}>{when(e)} {e.channel==="voice" && " · "+duration(e.seconds)}</p></div>
      <span className={"rounded-full px-3 py-1 text-xs font-medium "+(e.outcome==="failed"?"bg-rose-100 text-rose-800":"bg-indigo-100 text-indigo-800")}>{outcomes[e.outcome]}</span>
    </header>
    {!!e.actions.length && <div className="flex flex-wrap gap-2">{e.actions.map(a=><Link key={a} to={a==="handoff"?"/tickets":"/crm/appointments"} className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-900">{results[a]} ↗</Link>)}</div>}
    {e.recorded?<div className="space-y-2">
      <div className="flex justify-between text-sm"><h3 className="font-semibold">Call recording</h3><a href={url+"&audio&download"} download className={link}>Download audio</a></div>
      <audio className="w-full" controls preload="none" src={url+"&audio"}/>
    </div>:e.channel==="voice" && <p className={muted}>No audio saved for this call.</p>}
    <div>
      <div className="mb-3 flex items-center justify-between text-sm"><h3 className="font-semibold">Transcript</h3>
        {!!lines?.length && <button className={link} onClick={download}>Download text</button>}</div>
      {lines?.length?<div className="max-h-80 space-y-3 overflow-y-auto rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950">
        {lines.map((l,i)=><div key={i} className={l.speaker==="You"?"ml-auto w-fit max-w-[88%]":"w-fit max-w-[88%]"}>
          <p className={muted}>{l.speaker==="You"?"You":e.name}</p>
          <p className={"whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-sm "+(l.speaker==="You"?"bg-indigo-600 text-white":"bg-white dark:bg-zinc-800")}>{l.text}</p>
        </div>)}
      </div>:<p className={muted}>{lines===undefined?(error||"Loading…"):lines===null?"Transcript saving was off.":"No speech captured."}</p>}
    </div>
    {e.channel!=="local" && <form className="space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800" onSubmit={async event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      const sarvam=data.get("sarvam")?Number(data.get("sarvam")):null;
      const livekit=data.get("livekit")?Number(data.get("livekit")):null;
      setBusy(true);setNotice("");
      try{
        await load(url,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({sarvam,livekit})});
        update({...e,sarvam,livekit});setNotice("Usage saved.");
      }catch{setNotice("Usage could not be saved.");}finally{setBusy(false);}
    }}>
      <h3 className="text-sm font-semibold">Provider credits</h3>
      <p className={muted}>Enter actual usage for this session from your provider. Leave unknown amounts blank. Each snapshot counts separately.</p>
      <div className="flex flex-wrap items-end gap-3">
        {(["sarvam","livekit"] as const).map(key=>(key==="sarvam" || e.channel==="voice") && <label key={key} className="text-xs">{key==="sarvam"?"Sarvam":"LiveKit"}
          <input type="number" min="0" max="999999999" step="0.0001" className={field+" mt-1 block w-32"} placeholder="Unknown" name={key} defaultValue={e[key]??""}/></label>)}
        <button disabled={busy} className={field}>Save usage</button>
      </div>
    </form>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    <button disabled={busy} className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300" onClick={async()=>{
      if(!window.confirm("Permanently delete this history entry, audio, transcript and usage? CRM records will remain."))return;
      setBusy(true);
      try{await load(url,{method:"DELETE",headers:{"x-confirm-delete":"yes"}});remove();}
      catch{setNotice("Could not delete this entry.");setBusy(false);}
    }}><Trash2 size={14}/> Delete entry</button>
  </section>;
}

export default function History(){
  const [entries,setEntries]=useState<Entry[]>([]);
  const [selected,setSelected]=useState("");
  const [status,setStatus]=useState("Loading history…");
  const [query,setQuery]=useState("");
  const [channel,setChannel]=useState("");
  const [result,setResult]=useState("");
  const [days,setDays]=useState(0);
  const [now,setNow]=useState(0);
  useEffect(()=>{
    let active=true;
    load<Entry[]>(historyPath).then(rows=>{
      if(!active)return;
      setEntries(rows);setNow(Date.now());setStatus("");
      setSelected(new URLSearchParams(window.location.search).get("id")||"");
    }).catch(e=>{if(active)setStatus(e.message);});
    return ()=>{active=false;};
  },[]);
  const rows=entries.filter(e=>(!channel||channel===e.channel) && (!days||Date.parse(e.started)>=now-days*86400000)
    && (!result||result===e.outcome||e.actions.includes(result)) && e.name.toLowerCase().includes(query.trim().toLowerCase()));
  const current=rows.find(e=>e.id===selected)??rows[0];
  const calls=rows.filter(e=>e.channel==="voice");
  const total=calls.reduce((n,e)=>n+e.seconds,0);
  const usage=(key:"sarvam"|"livekit")=>{
    const eligible=key==="livekit"?calls:rows.filter(e=>e.channel!=="local");
    const known=eligible.filter(e=>e[key]!==null);
    return [key==="livekit"?"LiveKit credits":"Sarvam credits",known.length?String(Number(known.reduce((n,e)=>n+(e[key]??0),0).toFixed(4))):"—",
      known.length+" of "+eligible.length+" entered"];
  };
  const metrics=[["Voice calls",calls.length,calls.filter(e=>e.outcome==="failed").length+" failed"],
    ["Voice time",duration(total),calls.length?duration(Math.round(total/calls.length))+" average":"No calls"],
    ["Booked sessions",rows.filter(e=>e.actions.includes("book")).length,rows.filter(e=>e.actions.includes("handoff")).length+" with staff tickets"],
    usage("sarvam"),usage("livekit")];
  return <main className="mx-auto max-w-7xl space-y-5">
    <Link to="/agents/voice" className={link+" inline-flex items-center gap-1 text-sm"}><ArrowLeft size={15}/> Agent Studio</Link>
    <header><h1 className="text-2xl font-semibold tracking-tight">Call history</h1>
      <p className="mt-1 text-sm text-zinc-500">Your private calls and saved chats. Voice time includes connection attempts. Credits are entered manually.</p></header>
    <div className="flex flex-wrap gap-2">
      <label className={field+" flex flex-1 items-center gap-2"}><Search size={16}/><input aria-label="Search by agent" className="min-w-24 flex-1 bg-transparent" placeholder="Search by agent" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <select aria-label="Channel" className={field} value={channel} onChange={e=>setChannel(e.target.value)}><option value="">All channels</option>{Object.entries(channels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      <select aria-label="Outcome" className={field} value={result} onChange={e=>setResult(e.target.value)}><option value="">All outcomes</option>{Object.entries({...outcomes,...results}).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      <select aria-label="Period" className={field} value={days} onChange={e=>setDays(Number(e.target.value))}><option value="0">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{metrics.map(([label,value,detail])=><div key={label} className={panel+" p-4"}>
      <p className={muted}>{label}</p><p className="my-1 break-words text-xl font-semibold tabular-nums">{value}</p><p className={muted}>{detail}</p></div>)}</div>
    {current?<div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
      <section className={panel+" overflow-hidden"}>
        <h2 className="p-4 text-sm font-semibold">Sessions · {rows.length}</h2>
        <div className="max-h-72 overflow-y-auto lg:max-h-[65vh]">{rows.map(e=><button key={e.id} aria-pressed={current.id===e.id}
          className="flex w-full items-start gap-3 border-t border-zinc-100 p-4 text-left hover:bg-zinc-50 aria-pressed:bg-indigo-50 dark:border-zinc-800 dark:hover:bg-zinc-800 dark:aria-pressed:bg-indigo-950"
          onClick={()=>{setSelected(e.id);window.history.replaceState(null,"","?id="+e.id);}}>
          {e.channel==="voice"?<PhoneCall size={17}/>:<MessageSquareText size={17}/>}
          <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{e.name}</strong>
            <span className={muted+" block"}>{when(e)}</span>
            <span className={muted}>{channels[e.channel]} · {outcomes[e.outcome]} {e.channel==="voice" && " · "+duration(e.seconds)}</span>
            {!!e.actions.length && <span className="mt-1 block text-xs text-emerald-600">{e.actions.map(a=>results[a]).join(" · ")}</span>}
          </span>{e.recorded && <Headphones size={16}/>}
        </button>)}</div>
      </section>
      <Details key={current.id} entry={current} update={item=>setEntries(prev=>prev.map(e=>e.id===item.id?item:e))}
        remove={()=>{setEntries(prev=>prev.filter(e=>e.id!==current.id));window.history.replaceState(null,"",window.location.pathname);}}/>
    </div>:<div className={panel+" space-y-3 p-10 text-center text-sm"}>
      <p role="status">{status || (entries.length?"No sessions match these filters.":"No saved sessions yet. Try a free local simulation, then choose Save to history.")}</p>
      {!status && <Link to="/agents/voice" className={link}>Open Agent Studio →</Link>}
    </div>}
  </main>;
}
