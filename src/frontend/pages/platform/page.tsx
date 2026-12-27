import { Link } from "react-router-dom";
import {useLoaderData,useSearchParams} from "react-router-dom";
import {Activity,Building2,ClipboardList,Layers,LayoutDashboard,LogOut,Mail,Search,ShieldCheck,Users,Wallet} from "lucide-react";
import type {PlatformData} from "@/types/page-data";
import AccessButton from "./AccessButton";
import AccountForm from "@/frontend/pages/admin/accounts/AccountForm";
import InvitationForm from "@/components/auth/InvitationForm";
import InvitationHistory from "@/components/auth/InvitationHistory";
import {z} from "zod";

const sections=[
  ["Overview",LayoutDashboard],["Organizations",Building2],["Accounts",ShieldCheck],["Invitations",Mail],
  ["Services",Layers],["Usage",Activity],["Billing",Wallet],["Audit log",ClipboardList],
] as const;
const key=(name:string)=>name.toLowerCase().replace(" ","-");
const panel="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";
const heading="px-4 py-3 text-left font-semibold text-slate-500";
const cell="px-4 py-4";
const format=new Intl.NumberFormat("en-IN");
const rupees=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"});
function Status({enabled}:{enabled:boolean|null}){
  const tone=enabled===null?"bg-slate-100 text-slate-600":enabled?"bg-emerald-50 text-emerald-800":"bg-rose-50 text-rose-800";
  return <span className={"inline-flex rounded-full px-2 py-1 text-xs font-semibold "+tone}>
    {enabled===null?"No login":enabled?"Active":"Suspended"}
  </span>;
}

function Access({org,target,enabled,label,action}:{org:string;target?:string;enabled:boolean;label:string;action:string}){
  return <form action="/api/platform" method="post">
    <input type="hidden" name="action" value={action}/>
    <input type="hidden" name="org" value={org}/>
    {target && <input type="hidden" name="target" value={target}/>}
    <input type="hidden" name="enabled" value={String(!enabled)}/>
    <AccessButton enabled={!enabled} label={label}/>
  </form>;
}

export default function PlatformPage(){
  const {operator,organizations,people,audit,invitations}=useLoaderData<PlatformData>();
  const [searchParams]=useSearchParams();
  const params=Object.fromEntries(searchParams);
  const selected=sections.find(([name])=>key(name)===params.tab)?.[0] ?? "Overview";
  const org=organizations.find(item=>item.id===params.org);
  const query=(params.q||"").trim().slice(0,100);
  const match=(...values:(string|null)[])=>values.some(value=>value?.toLowerCase().includes(query.toLowerCase()));
  const href=(tab:string,id=org?.id)=>"/platform?"+new URLSearchParams({tab:key(tab),...(id?{org:id}:{})}).toString();
  const visible=organizations.filter(item=>(!org || org.id===item.id) && match(item.name,item.slug));
  const account=z.uuid().safeParse(params.account);
  const selectedAccount=account.success?account.data:null;
  const changedPerson=people.find(person=>person.account_id===selectedAccount && selectedAccount!==null);
  const summary=[
    ["Customer organizations",organizations.length,Building2],["Staff accounts",organizations.reduce((n,o)=>n+o.staff,0),ShieldCheck],
    ["Workspace clients",organizations.reduce((n,o)=>n+o.clients,0),Users],["Saved sessions",organizations.reduce((n,o)=>n+o.sessions,0),Activity]
  ] as const;
  const columns=selected==="Usage"?["Organization","Saved sessions","Voice minutes","Sarvam credits","LiveKit credits"]:
    selected==="Billing"?["Organization","Wallet balance","Sarvam credits","LiveKit credits"]:
    ["Organization","Access","Staff","Workspace clients","Controls"];
  const peopleTab=selected==="Accounts";
  return <div className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
    <aside className="bg-slate-950 text-slate-100 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <img src="/callsync.png" alt="" className="h-10 w-10" />
        <div><p className="font-semibold">CallSync</p><p className="text-xs text-slate-400">Platform console</p></div>
      </div>
      <nav aria-label="Platform console" className="flex flex-wrap gap-1 p-3 lg:flex-col">
        {sections.map(([name,Icon])=><Link key={name} to={href(name,name==="Overview"?"":org?.id)} aria-current={selected===name?"page":undefined}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 aria-[current=page]:bg-indigo-500/20 aria-[current=page]:text-indigo-100"><Icon size={17}/>{name}</Link>)}
      </nav>
      <div className="mt-auto border-t border-white/10 p-4 text-sm"><p className="truncate text-slate-400" title={operator}>{operator}</p>
        <form action="/api/platform" method="post"><button name="action" value="logout" className="mt-3 flex items-center gap-2 hover:underline"><LogOut size={16}/> Sign out</button></form></div>
    </aside>
    <main className="mx-auto w-full max-w-[1500px] space-y-6 p-5 sm:p-8">
      <header><p className="mb-2 text-sm font-semibold text-indigo-700">Super Admin</p>
        <h1 className="text-3xl font-semibold tracking-tight">{selected}</h1>
        {selected==="Billing" && <p className="mt-2 text-sm text-slate-500">Existing wallet balances and manually recorded provider credits.</p>}
        {selected==="Usage" && <p className="mt-2 text-sm text-slate-500">Usage recorded in Call History.</p>}
        {selected==="Services" && <p className="mt-2 text-sm text-slate-500">Grant or revoke browser voice and paid chat by organization.</p>}
      </header>
      {params.updated==="1" && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        {changedPerson ? changedPerson.enabled
          ? `Access restored for ${changedPerson.full_name}. They can sign in with the same account.`
          : `Access revoked for ${changedPerson.full_name}. Use Restore access on their row to let them sign in again.`
          : "Access changes saved."}
      </p>}
      {selected==="Overview" && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{summary.map(([label,value,Icon])=>
        <div key={label} className={panel+" p-4"}><Icon size={19} className="text-indigo-600"/><p className="mt-3 text-sm text-slate-500">{label}</p><p className="text-2xl font-semibold">{format.format(value)}</p></div>)}</div>}
      {selected!=="Overview" && <form key={searchParams.toString()} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="tab" value={key(selected)}/>
        <label className="text-xs font-medium text-slate-600">Organization
          <select name="org" defaultValue={org?.id||""} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="">All organizations</option>{organizations.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
        {selected!=="Audit log" && selected!=="Invitations" && <label className="text-xs font-medium text-slate-600">Search
          <input name="q" defaultValue={query} placeholder={peopleTab?"Name or email":"Organization name"} maxLength={100}
            className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"/></label>}
        <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium"><Search size={15}/> Apply filters</button>
      </form>}
      {selected==="Accounts" && org?.access_enabled &&
        <Link className="text-sm font-semibold text-indigo-700 hover:underline" to={href("Invitations")}>Manage admin invitations</Link>}
      {selected==="Invitations" && (org?.access_enabled ? <>
        <section className={panel+" space-y-3 p-4"} key={org.id}>
          <h2 className="font-semibold">Invite an admin to {org.name}</h2>
          <InvitationForm action="invite-admin" orgId={org.id}/>
        </section>
        <InvitationHistory key={org.id+"-history"} invitations={invitations} orgId={org.id}/>
      </> : <p className="text-sm text-slate-600">Select an active organization to invite its admin.</p>)}
      {selected==="Accounts" && <details className={panel+" p-4"}>
        <summary className="cursor-pointer font-semibold">Create an admin login manually</summary>
        <div className="mt-3 max-w-xl"><AccountForm organizations={organizations.filter(item=>item.access_enabled).map(({id,name})=>({id,name}))}
          selectedOrg={org?.access_enabled?org.id:undefined}/></div>
      </details>}
      {selected==="Services" ? <div className="grid gap-4 xl:grid-cols-2">{visible.map(item=>
        <form key={item.id} action="/api/platform" method="post" className={panel+" space-y-4 p-4"}>
          <input type="hidden" name="org" value={item.id}/>
          <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{item.name}</h2><Status enabled={item.access_enabled}/></div>
          <label className="flex items-center gap-2"><input type="checkbox" name="voice" defaultChecked={item.voice_enabled}/> Browser voice</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="paidChat" defaultChecked={item.paid_chat_enabled}/> Sarvam paid chat</label>
          <button name="action" value="services" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Save service access</button>
        </form>)}{!visible.length && <p>No organizations match these filters.</p>}</div> :
      selected!=="Invitations" && <section className={panel+" overflow-x-auto"}>
        {selected==="Overview" && <h2 className="border-b px-4 py-4 font-semibold">Organizations</h2>}
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50"><tr>{(peopleTab?["Name","Organization","Role","Access","Controls"]:
            selected==="Audit log"?["Time","Operator","Organization","Target","Change"]:columns).map(col=><th key={col} scope="col" className={heading}>{col}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {peopleTab ? people.map(person=><tr key={person.id} id={person.account_id?"account-"+person.account_id:undefined}
              className={person.account_id && person.account_id===selectedAccount?"bg-indigo-50":undefined}>
              <td className={cell}><p className="font-semibold">{person.full_name}</p><p className="text-xs text-slate-500">{person.email}</p></td>
              <td className={cell}><Link className="text-indigo-700 hover:underline" to={href("Organizations",person.org_id)}>{person.organization}</Link></td>
              <td className={cell+" capitalize"}>{person.role==="super_admin"?"Organization Admin":person.role}</td>
              <td className={cell}><Status enabled={person.enabled}/></td>
              <td className={cell}>{person.account_id && <Access org={person.org_id} target={person.account_id} label={person.full_name} enabled={Boolean(person.enabled)} action="staff"/>}</td>
            </tr>) : selected==="Audit log" ? audit.map(event=><tr key={event.id}>
              <td className={cell}>{new Date(event.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</td><td className={cell}>{event.operator_email}</td>
              <td className={cell}>{event.name}</td><td className={cell}>{event.target_label}</td><td className={cell}>{event.action}</td>
            </tr>) : visible.map(item=><tr key={item.id}>
              <td className={cell}><p className="font-semibold">{item.name}</p><p className="text-xs text-slate-500">{item.slug}</p></td>
              {selected==="Usage" ? <><td className={cell}>{format.format(item.sessions)}</td><td className={cell}>{format.format(item.seconds/60)}</td></> :
                selected==="Billing" ? <td className={cell}>{rupees.format(Number(item.wallet_balance))}</td> :
                <><td className={cell}><Status enabled={item.access_enabled}/></td><td className={cell}>{item.staff}</td><td className={cell}>{item.clients}</td>
                  <td className={cell}><div className="flex flex-wrap items-center gap-2"><Access org={item.id} label={item.name} enabled={item.access_enabled} action="organization"/>
                    <Link to={href("Services",item.id)} className="px-2 text-indigo-700 hover:underline">Services</Link>
                    <Link to={href("Accounts",item.id)} className="px-2 text-indigo-700 hover:underline">Accounts</Link>
                    {item.access_enabled && <Link to={href("Invitations",item.id)} className="px-2 text-indigo-700 hover:underline">Invitations</Link>}</div></td></>}
              {(selected==="Usage"||selected==="Billing") && <><td className={cell}>{item.sarvam??"Unknown"}</td><td className={cell}>{item.livekit??"Unknown"}</td></>}
            </tr>)}
            {(peopleTab?!people.length:selected==="Audit log"?!audit.length:!visible.length) &&
              <tr><td colSpan={5} className="p-6 text-slate-500">No records match these filters.</td></tr>}
          </tbody>
        </table>
      </section>}
    </main>
  </div>;
}
