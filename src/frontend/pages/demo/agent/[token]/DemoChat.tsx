"use client";

import {useEffect,useRef,useState} from "react";
import {MessageCircle,Send} from "lucide-react";

type Turn={question:string;answer:string};
export default function DemoChat({token,name,business,opening}:{token:string;name:string;business:string;opening:string}){
  const [question,setQuestion]=useState("");
  const [turns,setTurns]=useState<Turn[]>([]);
  const [pending,setPending]=useState("");
  const [error,setError]=useState("");
  const [closed,setClosed]=useState(false);
  const sending=useRef(false);
  const log=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[turns,pending]);
  async function ask(value:string){
    const text=value.trim();
    if(!text || closed || sending.current)return;
    sending.current=true;setPending(text);setQuestion("");setError("");
    try{
      const result=await fetch("/api/demo/agent/"+token,{method:"POST",credentials:"omit",
        headers:{"Content-Type":"application/json"},body:JSON.stringify({question:text})});
      const data=await result.json();
      if(!result.ok){
        if(result.status===404)setClosed(true);
        throw Error(data.error || "Please try again.");
      }
      setTurns(previous=>[...previous,{question:text,answer:data.answer}]);
    }catch(cause){setError(cause instanceof Error?cause.message:"Please try again.");setQuestion(text);}
    finally{sending.current=false;setPending("");}
  }
  const bubble="w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-relaxed";
  const reply=bubble+" bg-zinc-100 text-zinc-900";
  const visitor=bubble+" ml-auto bg-indigo-600 text-white";
  return <main className="min-h-screen bg-zinc-50 px-4 py-8 text-zinc-900 sm:py-14">
    <section className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-zinc-100 p-5">
        <MessageCircle aria-hidden className="size-11 rounded-xl bg-indigo-50 p-2.5 text-indigo-600"/>
        <div><h1 className="text-lg font-semibold">{business}</h1><p className="text-sm text-zinc-500">{name} · Free text demo</p></div>
      </header>
      <div ref={log} role="log" aria-label="Conversation" className="h-[48vh] min-h-48 space-y-3 overflow-y-auto p-5">
        <p className={reply}>{opening}</p>
        {turns.map((turn,index)=><div key={index} className="space-y-3"><p className={visitor}>{turn.question}</p><p className={reply}>{turn.answer}</p></div>)}
        {pending && <p className={visitor}>{pending}</p>}
      </div>
      <div className="space-y-3 border-t border-zinc-100 p-4">
        {!turns.length && !pending && !closed && <button className="rounded-full border border-indigo-200 px-3 py-2 text-xs text-indigo-700" onClick={()=>ask("What are your opening hours?")}>What are your opening hours?</button>}
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <form className="flex gap-2" onSubmit={e=>{e.preventDefault();void ask(question);}}>
          <input className="min-w-0 flex-1 rounded-xl border px-3 py-2" aria-label="Your question" placeholder="Ask about the business…" maxLength={500} disabled={!!pending || closed} value={question} onChange={e=>setQuestion(e.target.value)}/>
          <button aria-label="Send question" className="rounded-xl bg-indigo-600 px-4 text-white disabled:opacity-50" disabled={!question.trim() || !!pending || closed}><Send size={18}/></button>
        </form>
      </div>
    </section>
  </main>;
}
