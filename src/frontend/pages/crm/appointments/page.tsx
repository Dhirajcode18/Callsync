"use client";

import { Link } from "react-router-dom";
import {useClientSession} from "@/lib/auth/client-session";
import {useEffect,useState} from "react";
import {CalendarPlus, RefreshCw, ArrowRight} from "lucide-react";
import {actionNames,actionsRequest,displayTime,indiaToday,type Calendar} from "@/lib/agent-actions";

const field="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-normal dark:border-zinc-700 dark:bg-zinc-900";
const panel="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900";
const small="text-xs leading-5 text-zinc-500 dark:text-zinc-400";

export default function Appointments(){
  const manager=useClientSession()?.role==="manager";
  const [calendar,setCalendar]=useState<Calendar>();
  const [filter,setFilter]=useState("all");
  const [busy,setBusy]=useState(true);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    actionsRequest<Calendar>().then(data=>{if(active)setCalendar(data);})
      .catch(()=>{if(active)setError("Could not load appointments. Please refresh.");})
      .finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[]);
  async function update(body?:object,message=""){
    setBusy(true);setNotice("");setError("");
    try{
      if(body){
        const result=await actionsRequest<{added?:number}>(body);
        setNotice(result.added===undefined?message:
          result.added===0?"These times already exist.":result.added+" new slots added. Existing times were skipped.");
      }
      setCalendar(await actionsRequest<Calendar>());
    }catch(err){setError(err instanceof Error?err.message:"Please refresh the calendar.");}
    finally{setBusy(false);}
  }
  const slots=calendar?.slots||[];
  const shown=slots.filter(s=>filter==="all" || (filter==="booked")===!!s.appointment_id);
  return <div className="mx-auto max-w-6xl space-y-5 pb-12">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-bold">Appointments</h1>
        <p className="mt-1 text-sm text-zinc-500">Shared workspace calendar · India Standard Time · 30 minutes per visit</p></div>
      <div className="flex gap-4 text-sm font-medium">
        <button className="flex items-center gap-2" disabled={busy} onClick={()=>void update()}><RefreshCw size={15}/> Refresh</button>
        {!manager && <Link className="flex items-center gap-1 text-indigo-600" to="/agents/voice">Agent Studio <ArrowRight size={16}/></Link>}
      </div>
    </header>
    <form className={panel} onSubmit={e=>{
      e.preventDefault();
      const form=new FormData(e.currentTarget);
      void update({action:"slots",provider:form.get("provider"),start:form.get("date")+"T"+form.get("time"),count:Number(form.get("count"))});
    }}>
      <h2 className="font-semibold">Add availability</h2>
      <fieldset disabled={busy} className="grid items-end gap-3 text-sm font-medium sm:grid-cols-2 lg:grid-cols-5">
        <label>Provider or service<input className={field} name="provider" placeholder="e.g. Dr. Ananya" minLength={2} maxLength={80} required/></label>
        <label>Date<input className={field} name="date" type="date" required min={indiaToday()}/></label>
        <label>First slot<input className={field} name="time" type="time" required step={1800} defaultValue="10:00"/></label>
        <label>Consecutive slots<select name="count" className={field}>{Array.from({length:16},(_,i)=><option key={i} value={i+1}>{i+1} · {(i+1)*30} min</option>)}</select></label>
        <button className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-white disabled:opacity-50"><CalendarPlus size={16}/> Add slots</button>
      </fieldset>
      <p className={small}>Add each provider under the same name each time. Only times you add here are available for booking. No external calendar is connected.</p>
    </form>
    {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald-600">{notice}</p>}
    <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <section className={panel}>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Upcoming slots</h2>
          <div className="flex gap-1">{["all","open","booked"].map(key=><button key={key} aria-pressed={key===filter}
            className="rounded-lg px-3 py-1.5 text-xs font-medium capitalize aria-pressed:bg-indigo-600 aria-pressed:text-white" onClick={()=>setFilter(key)}>{key}</button>)}</div>
        </header>
        {!shown.length && <p className={small}>{busy?"Loading…":"No matching slots. Add availability above or change the filter."}</p>}
        <ul className="max-h-[36rem] divide-y divide-zinc-200 overflow-auto dark:divide-zinc-800">{shown.map(s=>
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold">{displayTime(s.starts_at)}</p>
              <p className="break-words">{s.provider}</p>
              {s.appointment_id && <p className={small+" break-words"}>{s.full_name} · {s.phone}<br/>{s.notes}</p>}
            </div>
            <span className={s.appointment_id?"text-xs font-semibold text-indigo-500":"text-xs font-semibold text-emerald-600"}>{s.appointment_id?"Booked":"Open"}</span>
            {s.appointment_id?s.can_cancel && <button disabled={busy} className="text-xs text-rose-600" onClick={()=>{
              if(window.confirm("Cancel this booking and reopen the slot? No notification will be sent."))void update({action:"cancel",appointment:s.appointment_id,confirm:true},"Booking cancelled. The slot is available again.");
            }}>Cancel booking</button>:s.can_manage && <button disabled={busy} className="text-xs text-zinc-500" onClick={()=>{
              if(window.confirm("Remove this open slot?"))void update({action:"remove",slot:s.id},"Slot removed.");
            }}>Remove</button>}
          </li>)}</ul>
      </section>
      <section className={panel}>
        <h2 className="font-semibold">Recent agent actions</h2>
        {!calendar?.activity.length && <p className={small}>Confirmed leads, bookings, tasks and staff requests appear here.</p>}
        <ul className="max-h-[36rem] space-y-4 overflow-auto">{calendar?.activity.map(a=>
          <li key={a.id} className="break-words border-l-2 border-indigo-300 pl-3 text-sm">
            <p className="font-semibold">{a.full_name} · {a.cancelled_at?"Cancelled":actionNames[a.kind]}</p>
            <p>{a.notes}</p>
            {a.due_at && <p>Due {displayTime(a.due_at)}</p>}
            <p className={small}>{a.agent_name} · {displayTime(a.created_at)}</p>
          </li>)}</ul>
        <div className="flex gap-4 text-sm text-indigo-600"><Link to="/crm/leads">Leads</Link><Link to="/crm/contacts">Contacts</Link><Link to="/tickets">Tickets</Link></div>
      </section>
    </div>
  </div>;
}
