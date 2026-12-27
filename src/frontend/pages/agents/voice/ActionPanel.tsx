"use client";

import { Link } from "react-router-dom";
import {useEffect,useState,useRef} from "react";
import {CheckCircle2,RefreshCw,UserPlus} from "lucide-react";
import {
  actionNames,actionsRequest,customer,displayTime,extractCustomer,indiaToday,localTime,
  type ActionKind,type AgentRef,type Calendar,type Receipt,type Slot,
} from "@/lib/agent-actions";

const input="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-normal dark:border-zinc-700 dark:bg-zinc-900";
const primary="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const note="text-xs leading-5 text-zinc-500 dark:text-zinc-400";

export default function ActionPanel({agent,lines,suggested,disabled=false,onComplete,historyId}:{
  historyId?:string;
  agent:AgentRef;lines:string[];suggested?:ActionKind;disabled?:boolean;onComplete?:()=>void;
}){
  const [open,setOpen]=useState(!!suggested);
  const [kind,setKind]=useState<ActionKind>(suggested||"lead");
  const [details,setDetails]=useState(()=>extractCustomer(lines));
  const [replace,setReplace]=useState(false);
  const [slots,setSlots]=useState<Slot[]>([]);
  const [slot,setSlot]=useState("");
  const [due,setDue]=useState("");
  const [review,setReview]=useState(false);
  const [saving,setSaving]=useState(false);
  const [loading,setLoading]=useState(suggested==="book");
  const [error,setError]=useState("");
  const [receipt,setReceipt]=useState<Receipt>();
  const [reload,setReload]=useState(0);
  const request=useRef("");
  const inFlight=useRef(false);
  const chosen=slots.find(s=>s.id===slot);

  useEffect(()=>{
    if(!open || kind!=="book")return;
    let active=true;
    actionsRequest<Calendar>().then(data=>{
      if(active)setSlots(data.slots.filter(s=>!s.appointment_id));
    }).catch(()=>{if(active)setError("Could not check availability. Refresh the times.");})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[open,kind,reload]);

  function refresh(){
    setSlot("");setLoading(true);setSlots([]);setError("");setReload(r=>r+1);
  }
  function edit(){
    setReview(false);setError("");request.current="";
  }
  function validate(){
    const parsed=customer.safeParse(details);
    if(!parsed.success){setError("Enter a name, valid phone number, optional email and a short request.");return;}
    if(kind==="book" && !chosen){setError("Select an available appointment time.");return;}
    if(kind==="followup" && (localTime(due)??0)<=Date.now()){setError("Choose a future follow-up time.");return;}
    setDetails(parsed.data);setReview(true);setError("");
    request.current=crypto.randomUUID();
  }
  async function submit(){
    if(inFlight.current || !review || !request.current)return;
    inFlight.current=true;setSaving(true);setError("");
    try{
      const result=await actionsRequest<Receipt>({action:"commit",confirm:true,agent,customer:details,kind,historyId,
        requestId:request.current,updateContact:replace,slot:kind==="book"?slot:undefined,due:kind==="followup"?due:undefined});
      setReceipt(result);
    }catch(err){
      setError(err instanceof Error?err.message:"Check the calendar before trying again.");
    }finally{setSaving(false);inFlight.current=false;}
  }
  function close(){
    setOpen(false);setReceipt(undefined);edit();setSlot("");setDue("");setReplace(false);
    onComplete?.();
  }

  if(!open)return <button disabled={disabled} className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 disabled:opacity-50 dark:text-indigo-300"
    onClick={()=>{setDetails(extractCustomer(lines));setOpen(true);if(kind==="book")refresh();}}>
    <UserPlus size={17}/> Create lead, book or follow up</button>;

  return <section className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-5 text-sm dark:border-indigo-900 dark:bg-zinc-900">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">{receipt?"Action saved":review?"Review before saving":"Customer details & CRM actions"}</h3>
      <Link to="/crm/appointments" target="_blank" className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">Manage availability ↗</Link>
    </div>
    {receipt?<div className="space-y-3">
      <p className="flex items-center gap-2 text-emerald-600"><CheckCircle2 size={18}/>{receipt.full_name} · {receipt.cancelled_at?"Booking cancelled":receipt.appointment_id?"Appointment booked":receipt.task_id?"Follow-up created":receipt.ticket_id?"Staff ticket created":"Lead saved"}</p>
      {receipt.starts_at && <p>{receipt.provider} · {displayTime(receipt.starts_at)} IST</p>}
      <p className={note}>Reference {(receipt.appointment_id||receipt.ticket_id||receipt.task_id||receipt.lead_id).slice(0,8)} · No external message sent.</p>
      <div className="flex flex-wrap items-center gap-4"><button className={primary} onClick={close}>Done</button>
        <Link className="text-indigo-600" to="/crm/leads">View leads</Link>
        <Link className="text-indigo-600" to={receipt.ticket_id?"/tickets":"/crm/appointments"}>{receipt.ticket_id?"View tickets":"View calendar & activity"}</Link>
      </div>
    </div>:<>
      <fieldset disabled={saving || disabled} className="min-w-0 space-y-4">
        {review?<div className="space-y-2 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800">
          <strong>{actionNames[kind]} · {details.name}</strong>
          <p className="break-words">{details.phone} {details.email}</p>
          <p className="break-words">{details.notes}</p>
          {kind==="book" && chosen && <p>{chosen.provider} · {displayTime(chosen.starts_at)} IST · 30 min</p>}
          {kind==="followup" && <p>Due {displayTime(due+":00+05:30")} IST</p>}
          <p className="text-amber-700 dark:text-amber-300">Confirming writes to your workspace CRM. Matching phone numbers reuse the contact and open lead. {replace?"The name and supplied email will replace existing values.":"Existing names and emails are preserved."} No message will be sent.</p>
        </div>:<>
          <p className={note}>Check any details suggested from the conversation. These fields stay in CallSync. Use fictional details for testing.</p>
          <div className="flex flex-wrap gap-2">{(Object.keys(actionNames) as ActionKind[]).map(k=>
            <button key={k} aria-pressed={kind===k} className="rounded-lg border px-3 py-2 text-xs aria-pressed:border-indigo-600 aria-pressed:bg-indigo-600 aria-pressed:text-white"
              onClick={()=>{setKind(k);setError("");if(k==="book")refresh();}}>{actionNames[k]}</button>)}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Customer name<input className={input} value={details.name} maxLength={100} onChange={e=>setDetails({...details,name:e.target.value})}/></label>
            <label>Phone number<input type="tel" placeholder="+91…" className={input} value={details.phone} maxLength={32} onChange={e=>setDetails({...details,phone:e.target.value})}/></label>
            <label>Email · optional<input type="email" className={input} value={details.email} maxLength={254} onChange={e=>setDetails({...details,email:e.target.value})}/></label>
            <label>Customer request<input className={input} value={details.notes} placeholder="e.g. General consultation" maxLength={400} onChange={e=>setDetails({...details,notes:e.target.value})}/></label>
          </div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={replace} onChange={e=>setReplace(e.target.checked)}/> Update the name and supplied email if this phone number already exists</label>
          {kind==="book" && <div className="space-y-2">
            <div className="flex justify-between gap-3"><span>Available times · IST</span>
              <button className="flex items-center gap-1 text-xs text-indigo-600" disabled={loading} onClick={refresh}><RefreshCw size={14}/> Refresh times</button></div>
            {loading?<p>Checking availability…</p>:slots.length?<select aria-label="Available times" className={input} value={slot} onChange={e=>setSlot(e.target.value)}>
              <option value="">Choose an available time</option>{slots.map(s=><option key={s.id} value={s.id}>{displayTime(s.starts_at)} · {s.provider}</option>)}</select>:
              <p>No open slots. <Link to="/crm/appointments" target="_blank" className="underline">Add availability</Link>, then refresh times.</p>}
          </div>}
          {kind==="followup" && <label className="block">Follow-up due · IST<input type="datetime-local" className={input} min={indiaToday()+"T00:00"} value={due} onChange={e=>setDue(e.target.value)}/></label>}
          {kind==="handoff" && <p className={note}>Create a high-priority support ticket for staff to pick up. No live transfer takes place.</p>}
          <p className={note}>Each action saves a contact and creates or reuses an open lead.</p>
        </>}
        {error && <p role="alert" className="text-rose-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-4">
          {review?<><button className={primary} onClick={submit}>{saving?"Saving…":"Confirm · "+actionNames[kind]}</button>
            <button onClick={edit}>Edit details</button></>:<button className={primary} disabled={kind==="book" && !chosen} onClick={validate}>Review action</button>}
          <button onClick={close}>Cancel</button>
        </div>
      </fieldset>
    </>}
  </section>;
}
