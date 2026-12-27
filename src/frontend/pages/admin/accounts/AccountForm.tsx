"use client";
import { Link } from "react-router-dom";
import { useRouter } from "@/frontend/navigation";
import {useState} from "react";
import {CheckCircle2} from "lucide-react";
import ClientPortalLink from "./ClientPortalLink";

type Props={contacts:{id:string;full_name:string}[];clientLoginPath?:string} | {organizations:{id:string;name:string}[];selectedOrg?:string};

export default function AccountForm(props:Props){
  const router=useRouter();
  const platform="organizations" in props ? props : null;
  const contacts="contacts" in props ? props.contacts : [];
  const [role,setRole]=useState("agent");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [created,setCreated]=useState<{email:string;password:string;role:string}|null>(null);
  const [showPassword,setShowPassword]=useState(false);
  const [showInitial,setShowInitial]=useState(false);
  const field="mt-1 block w-full rounded-lg border bg-transparent p-2 dark:bg-zinc-900";
  return <form className="grid gap-4 rounded-xl border p-5" onSubmit={async event=>{
    event.preventDefault();
    if(busy)return;
    const form=event.currentTarget;
    const body=new FormData(form);
    const details=Object.fromEntries(body);
    setBusy(true);setMessage("");setCreated(null);setShowPassword(false);
    try{
      const result=await fetch(platform?"/api/platform":"/api/settings/accounts",platform?{method:"POST",body}:
        {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(details)});
      const payload=await result.json();
      if(!result.ok)throw new Error(payload.error);
      setCreated({email:String(details.email).trim().toLowerCase(),password:String(details.password),role:platform?"admin":String(details.role)});
      form.reset();setRole("agent");setShowInitial(false);router.refresh();
    }catch(error){setMessage(error instanceof Error?error.message:"Try again.");}
    finally{setBusy(false);}
  }}>
    {platform ? <><input type="hidden" name="action" value="create-admin"/>
      <label>Organization<select name="org" required className={field} defaultValue={platform.selectedOrg||""}>
        <option value="">Choose an organization</option>
        {platform.organizations.map(org=><option key={org.id} value={org.id}>{org.name}</option>)}
      </select></label></> :
      <label>Role<select name="role" className={field} value={role} onChange={e=>setRole(e.target.value)}><option value="agent">Agent</option><option value="client">Client</option></select></label>}
    {platform || role==="agent" ? <label>Full name<input className={field} name="name" required maxLength={100}/></label> :
      <label>CRM contact<select className={field} name="contactId" required><option value="">Choose a contact</option>
        {contacts.map(c=><option key={c.id} value={c.id}>{c.full_name}</option>)}</select></label>}
    {role==="client" && !contacts.length && <Link className="underline" to="/crm/contacts">Add a contact in CRM</Link>}
    <label>Login email<input className={field} name="email" type="email" required/></label>
    <div>
      <label htmlFor="initial-account-password">Initial password</label>
      <div className="flex items-center gap-3">
        <input id="initial-account-password" className={field} name="password" type={showInitial?"text":"password"} minLength={12} maxLength={256} required autoComplete="new-password"/>
        <button type="button" className="shrink-0 text-sm underline" aria-controls="initial-account-password" onClick={()=>setShowInitial(value=>!value)}>{showInitial?"Hide password":"Show password"}</button>
      </div>
    </div>
    <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white disabled:opacity-50" disabled={busy || (role==="client" && !contacts.length)}>{busy?"Creating login…":"Create login"}</button>
    {message && <p role="alert">{message}</p>}
    {created && <section aria-labelledby="created-login" className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-slate-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-slate-100">
      <h2 id="created-login" role="status" className="flex items-center gap-2 font-semibold"><CheckCircle2 size={20} className="text-emerald-600" aria-hidden="true"/>{created.role==="admin"?"Organization Admin":created.role==="agent"?"Agent":"Client"} login created</h2>
      <label className="block text-sm">Login email<input className={field} readOnly value={created.email} onFocus={event=>event.target.select()}/></label>
      <label className="block text-sm">Initial password<input id="created-account-password" className={field} type={showPassword?"text":"password"} readOnly value={showPassword?created.password:"••••••••"}/></label>
      <p className="text-xs">The initial password is available here until you dismiss this confirmation or leave the page.</p>
      {created.role==="client" && "clientLoginPath" in props && props.clientLoginPath && <ClientPortalLink path={props.clientLoginPath}/>}
      <div className="flex flex-wrap gap-4 text-sm">
        <button type="button" aria-controls="created-account-password" className="font-medium underline" onClick={()=>setShowPassword(value=>!value)}>{showPassword?"Hide new password":"Reveal new password"}</button>
        <button type="button" className="font-medium underline" onClick={()=>{setCreated(null);setShowPassword(false);}}>Done</button>
      </div>
    </section>}
  </form>;
}
