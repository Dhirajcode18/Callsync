"use client";

import { useEffect, useState } from "react";
import { BookOpen, FileUp, Globe, MessageCircleQuestion, Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { Match, Source } from "@/lib/knowledge";

type Draft = {title:string;body:string;kind:string;id?:string;revision?:number;origin?:string|null};
const field="w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2.5 text-sm font-normal dark:border-zinc-700";
const button="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800";
const primary="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50";
const muted="text-xs font-normal leading-5 text-zinc-500 dark:text-zinc-400";

async function api(input?:object,id?:string){
  const options:RequestInit|undefined=input instanceof FormData
    ? {method:"POST",headers:{"x-knowledge-import":"1"},body:input}
    : input ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)} : undefined;
  const res=await fetch("/api/knowledge"+(id?"?id="+encodeURIComponent(id):""),options);
  const data=await res.json();
  if(!res.ok) throw new Error(data.error || "Please try again.");
  return data;
}

export default function Knowledge({selected=[],change}:{
  selected?:string[];change?:(ids:string[])=>void;
}){
  const [sources,setSources]=useState<Source[]>([]);
  const [draft,setDraft]=useState<Draft>();
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [query,setQuery]=useState("");
  const [matches,setMatches]=useState<Match[]>();
  const [url,setUrl]=useState("");
  useEffect(()=>{
    let active=true;
    api().then(data=>{if(active)setSources(data.sources);})
      .catch(()=>{if(active)setError("Unable to load your library. Refresh to retry.");})
      .finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[]);

  async function run(fn:()=>Promise<void>){
    setError("");setNotice("");setBusy(true);
    try {await fn();}
    catch(err){setError(err instanceof Error?err.message:"Try again.");}
    finally{setBusy(false);}
  }

  function add(kind:string){
    setError(""); setNotice(""); setMatches(undefined); setUrl("");
    setDraft({kind,title:"",body:""});
  }
  function save(){
    if(!draft) return;
    void run(async()=>{
      const result=await api({...draft,action:"save"});
      setDraft(undefined);setMatches(undefined);
      const attach=change && !draft.id && selected.length<12;
      if(attach) change([...selected,result.id]);
      setNotice(attach?"Saved and selected. Save the agent to finish linking.":"Saved to your library.");
      setSources((await api()).sources);
    });
  }
  function search(){
    void run(async()=>{
      const ids=change?selected:sources.map(s=>s.id);
      const result=await api({action:"search",question:query,ids:change?ids:undefined});
      setMatches(result.matches);
    });
  }

  const faq=draft?.kind==="faq";
  const importing=draft?.kind==="file" || (draft?.kind==="web" && !draft.origin);
  return <fieldset disabled={busy} className="min-w-0 space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 font-semibold"><BookOpen size={18}/> Knowledge library</div>
      <span className={muted}>{change?selected.length+" of 12 selected":sources.length+" saved sources"}</span>
    </div>
    {!draft ? <>
      <p className={muted}>{change?"Select sources for this agent, then save the draft.":"Add a source once. Select it from the Knowledge base step of any agent."} Edits to shared sources apply to every linked draft and published version.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={()=>add("file")}><FileUp size={16}/> Import file</button>
        <button type="button" className={button} onClick={()=>add("web")}><Globe size={16}/> Website</button>
        <button type="button" className={button} onClick={()=>add("faq")}><MessageCircleQuestion size={16}/> Add FAQ</button>
        <button type="button" className={button} onClick={()=>add("note")}><Plus size={16}/> Note</button>
      </div>
      {!sources.length && !busy && <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">Start with a price sheet, a public web page or a common customer question.</p>}
      {!!sources.length && <>
        <div className="flex gap-2">
          <input className={field} aria-label="Search knowledge" placeholder={change?"Test selected sources…":"Ask a question about your sources…"} maxLength={500} value={query}
            onChange={e=>{setQuery(e.target.value);setMatches(undefined);}} onKeyDown={e=>{if(e.key==="Enter" && query.trim() && (!change || selected.length)){e.preventDefault();search();}}}/>
          <button type="button" disabled={!query.trim() || (!!change && !selected.length)} className={button} onClick={search}><Search size={16}/> Search</button>
        </div>
        {matches && <div className="space-y-3 rounded-xl bg-indigo-50 p-4 text-sm dark:bg-indigo-950/30">
          <p className="font-semibold">{matches.length?"Top matches · Free local search":"No matching passages found."}</p>
          {matches.map((item,i)=><p className="break-words" key={i}><strong className="block text-xs text-indigo-600 dark:text-indigo-300">{item.title}</strong>{item.content}</p>)}
        </div>}
        <ul className="max-h-80 divide-y divide-zinc-100 overflow-auto dark:divide-zinc-800">
          {sources.map(source=><li key={source.id} className="flex items-center gap-2 py-3">
            <label className="flex min-w-0 flex-1 items-center gap-3 text-sm">
              {change && <input type="checkbox" className="size-4 shrink-0 accent-indigo-600" checked={selected.includes(source.id)}
                disabled={!selected.includes(source.id) && selected.length>=12}
                onChange={e=>{change(e.target.checked?[...selected,source.id]:selected.filter(id=>id!==source.id));setMatches(undefined);}}/>}
              <span className="min-w-0 break-words font-medium">{source.title}
                <span className={"block "+muted}>{source.kind.toUpperCase()} · {source.size.toLocaleString()} characters · {source.uses} linked agents</span>
              </span>
            </label>
            <button type="button" className={button} aria-label={"View or edit "+source.title} onClick={()=>void run(async()=>setDraft(await api(undefined,source.id)))}><Pencil size={14}/> Edit</button>
            {!change && <button type="button" className={button} aria-label={"Remove "+source.title} title={source.uses?"Detach from all agents first":"Remove"} disabled={!!source.uses}
              onClick={()=>{if(window.confirm("Permanently remove "+source.title+"?")) void run(async()=>{
                await api({action:"remove",id:source.id,revision:source.revision});
                setSources(s=>s.filter(x=>x.id!==source.id));setMatches(undefined);
              });}}><Trash2 size={14}/></button>}
          </li>)}
        </ul>
      </>}
    </> : <>
      <p className={muted}>Use public business information only. Review the text before saving. Files and images are not stored.</p>
      {draft.kind==="file" ? <>
        <label className="block text-sm font-medium">PDF, DOCX, XLSX, XLS, CSV, TXT or Markdown · Up to 5 MB
          <input className={field+" mt-2"} type="file" accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.md" onChange={e=>{
            const file=e.target.files?.[0];e.target.value="";
            if(file) void run(async()=>{
              if(file.size>5000000)throw Error("File exceeds 5 MB.");
              const form=new FormData();form.set("file",file);
              const result=await api(form);
              setDraft({...result,title:file.name.slice(0,180),origin:file.name});
            });
          }}/>
        </label><p className={muted}>PDFs require selectable text. Spreadsheet rows use the first row as column labels.</p>
      </> : importing ? <>
        <input aria-label="Website address" className={field} type="url" placeholder="https://example.com/services" value={url} onChange={e=>setUrl(e.target.value)}/>
        <p className={muted}>Imports one public HTTPS page as a snapshot. No sign-ins, crawling or automatic updates.</p>
      </> : <>
        {draft.origin && <p className={muted+" break-all"}>{draft.origin}</p>}
        <label className="block text-sm font-medium">{faq?"Question":"Source title"}
          <input className={field+" mt-1"} maxLength={180} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
        <label className="block text-sm font-medium">{faq?"Answer":"Review and edit text"}
          <textarea className={field+" mt-1"} rows={faq?4:10} maxLength={150000} value={draft.body} onChange={e=>setDraft({...draft,body:e.target.value})}/></label>
        <p className={muted}>{draft.body.length.toLocaleString()} / 150,000 characters{draft.id?" · Changes affect all linked agents.":""}</p>
      </>}
      <div className="flex flex-wrap gap-2">
        {!importing && <button type="button" className={primary} disabled={!draft.title.trim() || !draft.body.trim() || draft.body.length>150000} onClick={save}>Save source</button>}
        {importing && draft.kind==="web" && <button type="button" className={primary} disabled={!url.trim()} onClick={()=>void run(async()=>{
          const result=await api({action:"web",url:url.trim()});
          setDraft({...result,title:new URL(url).hostname,origin:url.trim()});
        })}>Preview page</button>}
        <button type="button" className={button} onClick={()=>{setDraft(undefined);setError("");}}>Cancel</button>
      </div>
    </>}
    {busy && <p role="status" className={muted}>Processing knowledge…</p>}
    {notice && <p role="status" className="text-sm text-emerald-600">{notice}</p>}
    {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
  </fieldset>;
}

