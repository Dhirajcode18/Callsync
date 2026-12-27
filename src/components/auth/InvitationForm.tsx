"use client";

import { useRouter } from "@/frontend/navigation";
import {useState} from "react";
import type {InvitationDelivery} from "@/lib/workspace-invitations";

type Props={action:"invite-admin";orgId:string} |
  {action:"invite";contacts:{id:string;full_name:string}[]};
type Result={link:string|null;delivery:InvitationDelivery};
const field="mt-1 block w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 dark:border-zinc-600";
export default function InvitationForm(props:Props){
  const [role,setRole]=useState("agent");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [result,setResult]=useState<Result>();
  const router=useRouter();
  return <form className="grid max-w-xl gap-3 text-sm" onSubmit={async event=>{
    event.preventDefault();
    if(busy)return;
    const form=event.currentTarget;
    const fields=new FormData(form);
    setBusy(true);setMessage("");setResult(undefined);
    try{
      const response=await fetch("/api/invitations",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...Object.fromEntries(fields),action:props.action,
          orgId:props.action==="invite-admin"?props.orgId:undefined})});
      const data=await response.json();
      if(!response.ok)throw Error(data.error);
      form.reset();setRole("agent");setResult(data);router.refresh();
    }catch(error){setMessage(error instanceof Error?error.message:"Could not create invitation.");}
    finally{setBusy(false);}
  }}>
    <label>{props.action==="invite"?"Invitee email":"Organization Admin email"}<input required type="email" name="email" maxLength={254} className={field}/></label>
    {props.action==="invite" && <>
      <label>Role<select name="role" className={field} value={role} onChange={e=>setRole(e.target.value)}>
        <option value="agent">Agent</option><option value="manager">Manager</option>
        <option value="super_admin">Organization Admin</option><option value="client">Client</option>
      </select></label>
      {role==="client" && <label>CRM contact<select name="contactId" className={field} required>
        <option value="">Choose a contact</option>{props.contacts.map(c=><option key={c.id} value={c.id}>{c.full_name}</option>)}
      </select></label>}
    </>}
    <p>The recipient gets an email with a link to accept their invitation.</p>
    <button disabled={busy} className="w-fit rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
      {busy?"Sending…":"Send invitation"}
    </button>
    {message && <p role="alert" className="text-rose-700 dark:text-rose-300">{message}</p>}
    {result && <div className="space-y-2 rounded-lg border p-3">
      <p role="status">{result.delivery==="sent"?"Invitation submitted to the email provider.":
        result.delivery==="failed"?"Email delivery failed. Share the invitation link directly.":
        result.delivery==="test_recipient_only"?"Email not sent. CallSync is limited to the configured test inbox. Local links work only on this computer.":
        "Email delivery needs a verified sender and a public workspace URL."}</p>
      {result.link && <label className="block">Invitation link<input className={field} readOnly value={result.link} onFocus={e=>e.target.select()}/></label>}
      {!result.link && <p>Set the public workspace URL before generating a new link.</p>}
    </div>}
  </form>;
}
