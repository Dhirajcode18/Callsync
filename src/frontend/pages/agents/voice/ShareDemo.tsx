"use client";

import {useEffect,useState} from "react";
import {useClientSession} from "@/lib/auth/client-session";

export default function ShareDemo({id}:{id:string}){
  const admin=useClientSession()?.role==="super_admin";
  const endpoint="/api/agents/share?id="+id;
  const [path,setPath]=useState<string|null>();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!admin)return;
    let active=true;
    fetch(endpoint,{cache:"no-store"}).then(async res=>{
      const data=await res.json();
      if(!res.ok)throw Error(data.error);
      if(active){setPath(data.path);setMessage("");}
    }).catch(()=>{if(active)setMessage("Could not load the demo link.");});
    return ()=>{active=false;};
  },[admin,endpoint,attempt]);
  if(!admin)return null;
  const url=path?new URL(path,window.location.origin).href:"";
  async function change(enabled:boolean){
    setBusy(true);setMessage("");
    try{
      const res=await fetch(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled})});
      const data=await res.json();
      if(!res.ok)throw Error(data.error);
      setPath(data.path);setMessage(enabled?"Demo link ready.":"Demo link disabled.");
    }catch(error){setMessage(error instanceof Error?error.message:"Please try again.");}
    finally{setBusy(false);}
  }
  const button="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50";
  return <section className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
    <h2 className="font-semibold">Share demo</h2>
    <p className="text-sm text-zinc-500">Anyone with the link can ask questions about your published business notes and linked knowledge sources. Updates to those sources appear in the demo.</p>
    {url && <input readOnly aria-label="Demo link" className="w-full rounded-lg border px-3 py-2 text-sm" value={url} onFocus={e=>e.target.select()}/>}
    <div className="flex flex-wrap items-center gap-2">
      {path===undefined ? message && <button className={button} onClick={()=>setAttempt(n=>n+1)}>Retry</button>
        : path ? <>
          <button className={button} onClick={async()=>{
            try{await navigator.clipboard.writeText(url);setMessage("Link copied.");}
            catch{setMessage("Select the link above and copy it.");}
          }}>Copy demo link</button>
          <a className={button} href={url} target="_blank" rel="noreferrer">Open demo</a>
          <button disabled={busy} className="px-2 text-sm text-rose-600" onClick={()=>change(false)}>Disable link</button>
        </> : <button disabled={busy} className={button} onClick={()=>change(true)}>Enable demo link</button>}
    </div>
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
