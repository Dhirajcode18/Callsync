"use client";

import { useRef, useState } from "react";
import {
  Background, Controls, Handle, MarkerType, Position, ReactFlow,
  type Node, type NodeProps, type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { BookOpen, Check, GitBranch, MessageSquare, PhoneOff, Play, RotateCcw, Trash2, CalendarCheck, UserPlus, Headphones, Clock } from "lucide-react";
import { advance, bookingFlow, exampleFlow, flowError, inboundCallFlow, labels, type Block, type Flow } from "@/lib/conversation-flow";
import { isAction } from "@/lib/agent-actions";

type Card = Node<{block:Block;number:number;active:boolean;onPath:boolean}, "step">;
const icons={start:Play,prompt:MessageSquare,condition:GitBranch,knowledge:BookOpen,end:PhoneOff,book:CalendarCheck,lead:UserPlus,followup:Clock,handoff:Headphones};
const colors={start:"#047857",prompt:"#4f46e5",condition:"#b45309",knowledge:"#0369a1",end:"#be123c",book:"#047857",lead:"#0f766e",followup:"#7c3aed",handoff:"#be185d"};
const btn="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800";
const field="mt-1 w-full rounded-lg border border-zinc-200 bg-white p-2 text-sm font-normal dark:border-zinc-700 dark:bg-zinc-900";
const port={width:13,height:13,border:"2px solid white"};

function StepCard({data}:NodeProps<Card>){
  const {kind,text}=data.block;
  const Icon=icons[kind];
  const color=colors[kind];
  return <div className="relative w-[235px] rounded-xl border-2 bg-white p-3 text-zinc-900 shadow-sm"
    style={{borderColor:data.active?color:data.onPath?"#10b981":"#e4e4e7",boxShadow:data.active?"0 0 0 4px "+color+"22":undefined}}>
    {kind!=="start" && <Handle type="target" position={Position.Top} style={{...port,background:"#71717a"}}/>}
    <div className="flex items-center gap-2 text-xs font-bold" style={{color}}>
      <Icon size={16}/>{data.number}. {labels[kind]}
      {data.onPath && <Check size={15} className="ml-auto text-emerald-600"/>}
    </div>
    <p className="mt-2 line-clamp-2 break-words text-sm font-normal leading-5">{text || "Add text"}</p>
    {kind==="condition" && <div className="mt-3 flex justify-around text-[11px] font-semibold"><span className="text-emerald-700">Match</span><span className="text-amber-700">Otherwise</span></div>}
    {kind!=="end" && <Handle type="source" id="next" position={Position.Bottom} style={{...port,left:kind==="condition"?"25%":"50%",background:kind==="condition"?"#059669":color}}/>}
    {kind==="condition" && <Handle type="source" id="otherwise" position={Position.Bottom} style={{...port,left:"75%",background:"#d97706"}}/>}
  </div>;
}
const nodeTypes={step:StepCard};
const defaults={prompt:"How can I help you?",condition:"appointment, booking",knowledge:"Answer from the knowledge base.",
  lead:"Review customer details to save this enquiry.",book:"Check available times and review the appointment details.",
  followup:"Choose a time for a follow-up.",handoff:"Review the request for our support team.",
  end:"Thank you for your time. Goodbye!"};

export default function FlowBuilder({flow,opening,customOpening,onOpening,clinic,onChange,onExit}:{
  customOpening:string;onOpening:(value:string)=>void;
  flow:Flow;opening:string;clinic:boolean;onChange:(value:Flow)=>void;onExit:()=>void;
}){
  const [selected,setSelected]=useState("start");
  const [path,setPath]=useState(["start"]);
  const [question,setQuestion]=useState("");
  const [turns,setTurns]=useState<{caller:string;reply:string;checks:string[]}[]>([]);
  const api=useRef<ReactFlowInstance<Card>|null>(null);
  const canvas=useRef<HTMLDivElement>(null);
  const current=flow.find(n=>n.id===selected) || flow[0];
  const error=flowError(flow);
  const finished=flow.find(n=>n.id===path[path.length-1])?.kind==="end";
  const nodes:Card[]=flow.map((n,i)=>({
    id:n.id,position:{x:n.x,y:n.y},type:"step",
    data:{block:n.kind==="start"?{...n,text:opening}:n,number:i+1,active:current.id===n.id,onPath:path.includes(n.id)},
  }));
  const edges=flow.flatMap(n=>(["next","otherwise"] as const).flatMap(port=>{
    const target=n[port];
    if(!target) return [];
    const used=path.some((id,i)=>id===n.id && path[i+1]===target);
    const color=used?"#059669":port==="otherwise"?"#d97706":n.kind==="condition"?"#059669":"#818cf8";
    return [{id:n.id+"-"+port,source:n.id,sourceHandle:port,target,animated:used,
      style:{stroke:color,strokeWidth:used?3:2},markerEnd:{type:MarkerType.ArrowClosed,color}}];
  }));

  function reset(){
    setPath(["start"]);setQuestion("");setTurns([]);
  }
  function change(value:Flow){
    reset();onChange(value);
  }
  function patch(id:string,fields:Partial<Block>){
    change(flow.map(n=>n.id===id?{...n,...fields}:n));
  }
  function focus(id:string){
    setSelected(id);
    void api.current?.fitView({nodes:[{id}],maxZoom:1,padding:0.5,duration:180});
  }
  function add(kind:keyof typeof defaults,x:number,y:number){
    if(flow.length>=20) return;
    const id=crypto.randomUUID().slice(0,12);
    const item:Block={id,kind,text:defaults[kind],x:Math.round(x),y:Math.round(y)};
    change([...flow,item]);setSelected(id);
  }
  function addNext(kind:keyof typeof defaults){
    const rect=canvas.current?.getBoundingClientRect();
    const point=rect && api.current?.screenToFlowPosition({x:rect.left+rect.width/2,y:rect.top+rect.height/2});
    let x=(point?.x??240)-110;
    const y=(point?.y??240)-45;
    while(flow.some(n=>Math.abs(n.x-x)<210 && Math.abs(n.y-y)<110)) x+=250;
    add(kind,x,y);
    setTimeout(()=>void api.current?.fitView({padding:0.12,maxZoom:1,duration:180}),60);
  }
  function destination(port:"next"|"otherwise"){
    return <label className="min-w-0 flex-1 text-xs">{current.kind!=="condition"?"Next block":port==="next"?"Match":"Otherwise"}
      <select className={field} value={current[port]||""} onChange={e=>patch(current.id,{[port]:e.target.value||undefined})}>
        <option value="">Choose a block</option>
        {flow.map((n,i)=>n.kind!=="start" && n.id!==current.id &&
          <option key={n.id} value={n.id}>{i+1}. {labels[n.kind]} · {n.text.slice(0,30)}</option>)}
      </select>
    </label>;
  }
  function tryPath(caller=question){
    if(!caller.trim() || error || finished) return;
    const turn=advance(flow,path[path.length-1],caller);
    if(!turn) return;
    setPath([...path,...turn.path]);
    setTurns([...turns,{caller,reply:turn.node.text,checks:[...turn.checks,labels[turn.node.kind]]}]);
    setQuestion("");
    focus(turn.node.id);
  }

  return <div className="space-y-3">
    <div className="rounded-xl bg-indigo-50 p-4 text-sm leading-6 dark:bg-indigo-950/40">
      <h3 className="font-semibold text-indigo-800 dark:text-indigo-200">Incoming browser call · LiveKit + Sarvam</h3>
      <p className="mt-1 font-normal">The agent greets the caller. Each spoken reply follows the connected keyword checks to one response. Closing ends the call after the agent speaks.</p>
      <p className="mt-1 text-xs font-normal">Staff requests, callbacks and bookings need review after the call. No phone number is dialed or transferred.</p>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(defaults) as (keyof typeof defaults)[]).map(kind=>{
        const Icon=icons[kind];
        return <button type="button" key={kind} className={btn} draggable disabled={flow.length>=20}
          onDragStart={e=>e.dataTransfer.setData("application/agent-block",kind)} onClick={()=>addNext(kind)}>
          <Icon size={15} color={colors[kind]}/> + {labels[kind]}</button>;
      })}
      <button type="button" className={btn} onClick={()=>{
        if(!window.confirm("Replace this canvas with the incoming call template?"))return;
        change(inboundCallFlow());setSelected("start");
        setTimeout(()=>void api.current?.fitView({padding:0.12}),60);
      }}>Incoming call template</button>
      <button className={btn} onClick={()=>{
        if(!window.confirm("Replace this canvas with an appointment and FAQ example?")) return;
        change(exampleFlow(clinic));setSelected("start");
        setTimeout(()=>void api.current?.fitView({padding:0.12}),60);
      }}>Branch example</button>
      <button className={btn} onClick={()=>{
        if(!window.confirm("Replace the canvas with a booking and follow-up example?"))return;
        change(bookingFlow());setSelected("booking");
        setTimeout(()=>void api.current?.fitView({padding:0.12}),60);
      }}>Booking example</button>
    </div>
    <p className="text-xs leading-5 text-zinc-500">Click or drag a block onto the canvas. Drag a bottom dot to the top of another block. Select a block to edit it or choose its next path below.</p>
    <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_15rem]">
      <div ref={canvas} className="h-[480px] min-w-0 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950"
        onDragOver={e=>e.preventDefault()} onDrop={e=>{
          e.preventDefault();
          const kind=e.dataTransfer.getData("application/agent-block") as keyof typeof defaults;
          if(!Object.hasOwn(defaults,kind) || !api.current) return;
          const point=api.current.screenToFlowPosition({x:e.clientX,y:e.clientY});
          add(kind,point.x-117,point.y-40);
        }}>
        <ReactFlow<Card> nodes={nodes} edges={edges} nodeTypes={nodeTypes}
          fitView fitViewOptions={{padding:0.12,maxZoom:1}} minZoom={0.15} maxZoom={1.6}
          deleteKeyCode={null} onInit={instance=>{api.current=instance;}}
          onNodeClick={(_,node)=>setSelected(node.id)}
          onNodesChange={changes=>{
            let moved=false;
            const value=flow.map(n=>{
              const position=changes.getForNode(n.id).find(c=>c.type==="position")?.position;
              if(!position) return n;
              moved=true; return {...n,x:Math.round(position.x),y:Math.round(position.y)};
            });
            if(moved) onChange(value);
          }}
          onConnect={({source,sourceHandle,target})=>{
            if(source!==target && target!=="start" && (sourceHandle==="next"||sourceHandle==="otherwise"))
              patch(source,{[sourceHandle]:target});
          }}>
          <Controls showInteractive={false}/><Background gap={18} size={1}/>
        </ReactFlow>
      </div>
      <aside className="min-w-0 space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
        <label className="block text-xs">Selected block
          <select className={field} value={current.id} onChange={e=>focus(e.target.value)}>
            {flow.map((n,i)=><option key={n.id} value={n.id}>{i+1}. {labels[n.kind]}</option>)}
          </select>
        </label>
        {current.kind==="start"?<div className="space-y-2"><label className="text-xs">Spoken greeting
          <textarea className={field} rows={5} maxLength={160} value={customOpening} placeholder={opening}
            onChange={e=>{reset();onOpening(e.target.value);}}/></label>
          <p className="text-xs text-zinc-500">Leave blank for the automatic greeting. Ask a question that helps route the first reply.</p></div>:
          <label className="block text-xs">{current.kind==="condition"?"Keywords or phrases, separated by commas":current.kind==="knowledge"?"Answer instructions":"Message or instruction"}
            <textarea rows={4} className={field} maxLength={180} value={current.text} onChange={e=>patch(current.id,{text:e.target.value})}/>
          </label>}
        {current.kind==="condition" && <p className="text-xs leading-5 text-zinc-500">Any whole keyword or phrase in the latest message follows Match. All other messages follow Otherwise.</p>}
        {isAction(current.kind) && <p className="text-xs leading-5 text-zinc-500">This opens a review form in the text playground or after a browser call. Only confirmation writes to the CRM. Testing a path here never saves customer data.</p>}
        {current.kind!=="end" && <div className="flex flex-col gap-3">{destination("next")}{current.kind==="condition" && destination("otherwise")}</div>}
        {current.kind!=="start" && <button className={btn+" text-rose-600"} onClick={()=>{
          change(flow.filter(n=>n.id!==current.id).map(n=>({...n,next:n.next===current.id?undefined:n.next,otherwise:n.otherwise===current.id?undefined:n.otherwise})));
          setSelected("start");
        }}><Trash2 size={14}/> Delete block</button>}
      </aside>
    </div>
    {error?<p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{error}</p>:
      <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:bg-emerald-950/20">
        <div className="flex items-center justify-between"><strong>Test a path · Free</strong><button className={btn} onClick={()=>{reset();focus("start");}}><RotateCcw size={14}/> Reset</button></div>
        <p className="text-xs">Try a caller reply to see which node runs. The preview shows instructions, without using the microphone or calling Sarvam.</p>
        <div className="space-y-2 text-sm font-normal" aria-live="polite">
          <p className="w-fit max-w-[90%] rounded-xl bg-white p-3 dark:bg-zinc-900">{opening}</p>
          {turns.map((turn,i)=><div key={i} className="space-y-2">
            <p className="ml-auto w-fit max-w-[90%] break-words rounded-xl bg-indigo-600 p-3 text-white">{turn.caller}</p>
            <div className="max-w-[90%] rounded-xl bg-white p-3 dark:bg-zinc-900">
              <strong className="text-xs text-indigo-600 dark:text-indigo-300">{turn.checks.join(" → ")}</strong>
              <p className="break-words">{turn.reply}</p>
            </div>
          </div>)}
        </div>
        {path.length===1 && flow.some(n=>n.id==="staff") && <div className="flex flex-wrap gap-2">
          {["Can I speak to a person?","Please call me back","What are your hours?"].map(line=>
            <button key={line} type="button" className={btn} onClick={()=>tryPath(line)}>{line}</button>)}
        </div>}
        {!finished && <div className="flex items-end gap-2"><input aria-label="Simulated customer message" className={field} maxLength={500} value={question}
          onChange={e=>setQuestion(e.target.value)} placeholder="Try “I need an appointment”" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();tryPath();}}}/>
          <button className="shrink-0 rounded-lg bg-emerald-700 px-4 py-2 text-white disabled:opacity-50" disabled={!question.trim()} onClick={()=>tryPath()}>Run step</button></div>}
        <p className="break-words text-xs">{path.map(id=>flow.findIndex(n=>n.id===id)+1).join(" → ")}{finished?" · Complete":""}</p>
        {finished && <p role="status" className="text-sm">Call ended. Reset to try another branch.</p>}
      </div>}
    <button className="text-xs text-zinc-500 underline" onClick={onExit}>Return to original step list</button>
  </div>;
}
