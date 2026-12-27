import {ArrowUpRight, BriefcaseBusiness, Headphones, Phone, Users} from "lucide-react";
import {Link} from "react-router-dom";
import {useState} from "react";
import {callWorkspaceAction} from "@/frontend/workspace-actions";
import {useRevOSStore} from "@/store/revos-store";

const panel = "rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
const subtle = "text-sm text-zinc-500 dark:text-zinc-400";

export default function ManagerDashboard() {
  const {agents,currentAgentId,organization,leads,calls,tickets,tasks,hydrateFromBackend}=useRevOSStore();
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  const [adding,setAdding]=useState(false);
  async function save(action:"createTaskAction"|"updateTaskStatusAction",payload:unknown) {
    setSaving(true);
    setMessage("");
    try {
      const result=await callWorkspaceAction(action,payload);
      if(!result.success) throw Error();
      setAdding(false);
      const refreshed=await hydrateFromBackend();
      setMessage(refreshed ? "Task saved." : "Task saved. Refresh to see the latest changes.");
    } catch {
      setMessage("Could not save the task. Check your team assignment and try again.");
    } finally { setSaving(false); }
  }
  const team=agents.filter(agent=>agent.id!==currentAgentId && agent.role==="agent");
  const open=leads.filter(lead=>lead.status==="open");
  const pending=tasks.filter(task=>task.status!=="completed").sort((a,b)=>Date.parse(a.due_at)-Date.parse(b.due_at));
  const cards=[
    {label:"Open leads",value:open.length,icon:BriefcaseBusiness,to:"/crm/leads"},
    {label:"Team calls",value:calls.length,icon:Phone,to:"/telephony/logs"},
    {label:"Unresolved tickets",value:tickets.filter(t=>t.status!=="closed").length,icon:Headphones,to:"/tickets"},
  ];
  return <main className="mx-auto max-w-7xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">{organization.name} · Manager</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Team dashboard</h1>
        <p className={subtle+" mt-2"}>Your activity and work assigned to your team.</p>
      </div>
      <Link to="/reports" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">Team reports <ArrowUpRight size={16}/></Link>
    </header>
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map(({label,value,icon:Icon,to})=><Link key={label} to={to} className={panel+" p-5 hover:border-indigo-400"}>
        <div className="flex items-center justify-between gap-2 text-sm font-medium"><span>{label}</span><Icon size={19} className="text-indigo-500"/></div>
        <p className="mt-3 text-3xl font-semibold tabular-nums">{value}</p>
      </Link>)}
    </div>
    <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <section className={panel+" min-w-0 p-5"}>
        <h2 className="flex items-center gap-2 font-semibold"><Users size={18}/> Assigned agents ({team.length})</h2>
        {team.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-right text-sm">
          <thead className={subtle}><tr><th className="py-3 text-left">Agent</th><th>Open leads</th><th>Calls</th><th>Tasks due</th></tr></thead>
          <tbody>{team.map(agent=><tr key={agent.id} className="border-t border-zinc-100 tabular-nums dark:border-zinc-800">
            <td className="py-4 text-left font-medium">{agent.full_name}<div className="text-xs font-normal capitalize text-zinc-500">{agent.status.replaceAll("_"," ")}</div></td>
            <td>{open.filter(item=>item.assigned_to===agent.id).length}</td>
            <td>{calls.filter(item=>item.agent_id===agent.id).length}</td>
            <td>{pending.filter(item=>item.assigned_to===agent.id).length}</td>
          </tr>)}</tbody>
        </table></div> : <p className={subtle+" mt-4"}>No agents assigned yet. Your organization Admin can assign agents in Accounts &amp; invitations. Until then, only your own activity appears here.</p>}
      </section>
      <section className={panel+" p-5"}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Open tasks ({pending.length})</h2>
          <button className="text-sm font-semibold text-indigo-600 dark:text-indigo-400" disabled={saving}
            onClick={()=>{setAdding(!adding);setMessage("");}}>{adding?"Cancel":"+ Assign task"}</button>
        </div>
        {adding && <form className="mt-4 grid gap-3 text-sm" onSubmit={event=>{
          event.preventDefault();
          const data=new FormData(event.currentTarget);
          void save("createTaskAction",{title:String(data.get("title")).trim(),assigned_to:data.get("owner"),
            due_at:new Date(String(data.get("due"))).toISOString()});
        }}>
          <label>Task<input className="mt-1 block w-full rounded-lg border bg-transparent p-2" name="title" required pattern=".*\S.*" maxLength={200}/></label>
          <label>Assigned to<select className="mt-1 block w-full rounded-lg border bg-white p-2 dark:bg-zinc-900" name="owner" defaultValue={currentAgentId}>
            {agents.map(agent=><option key={agent.id} value={agent.id}>{agent.full_name}</option>)}
          </select></label>
          <label>Due date and time<input type="datetime-local" required name="due" className="mt-1 block w-full rounded-lg border bg-transparent p-2"/></label>
          <button disabled={saving} className="rounded-lg bg-indigo-600 p-2 font-semibold text-white">Save task</button>
        </form>}
        {message && <p role="status" className={subtle+" mt-3"}>{message}</p>}
        {!pending.length && <p className={subtle+" mt-4"}>No outstanding tasks.</p>}
        {pending.map(task=><label key={task.id} className="mt-4 flex items-start gap-3 border-t border-zinc-100 pt-4 text-sm dark:border-zinc-800">
          <input type="checkbox" checked={false} disabled={saving} className="mt-1 size-4 accent-indigo-600"
            onChange={()=>void save("updateTaskStatusAction",{task_id:task.id,status:"completed"})}/>
          <span>{task.title}<span className="mt-1 block text-xs text-zinc-500">{agents.find(a=>a.id===task.assigned_to)?.full_name} · {new Date(task.due_at).toLocaleString()}</span></span>
        </label>)}
      </section>
    </div>
  </main>;
}
