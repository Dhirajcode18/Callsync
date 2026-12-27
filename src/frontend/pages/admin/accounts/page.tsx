import {useLoaderData} from "react-router-dom";
import type {WorkspaceAccounts} from "@/types/page-data";
import AccountForm from "./AccountForm";
import ClientPortalLink from "./ClientPortalLink";
import InvitationForm from "@/components/auth/InvitationForm";
import ClientAccess from "./ClientAccess";
import InvitationHistory from "@/components/auth/InvitationHistory";
import {useState} from "react";
import {useRevalidator} from "react-router-dom";

type Person = WorkspaceAccounts["people"][number];

function ReportingManager({agent,managers}:{agent:Person;managers:Person[]}) {
  const [message,setMessage]=useState("");
  const [saving,setSaving]=useState(false);
  const {revalidate}=useRevalidator();
  return <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
    <label>Reporting manager
      <select className="ml-2 rounded-lg border bg-white px-3 py-2 dark:bg-zinc-900"
        value={agent.manager_id ?? ""} disabled={saving}
        onChange={async event=>{
          const managerId=event.target.value || null;
          setSaving(true);
          setMessage("Saving…");
          try {
            const response=await fetch("/api/settings/accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({action:"assign-manager",agentId:agent.account_id,managerId})});
            if(!response.ok)throw Error();
            await revalidate();
            setMessage("Saved");
          } catch {setMessage("Could not save the assignment. Refresh and try again.");}
          finally {setSaving(false);}
        }}>
        <option value="">Unassigned</option>
        {managers.map(manager=><option key={manager.account_id} value={manager.account_id} disabled={!manager.enabled}>
          {manager.full_name} · {manager.email}{!manager.enabled && " (inactive)"}
        </option>)}
      </select>
    </label>
    <span role="status">{message}</span>
  </div>;
}

export default function Accounts(){
  const {contacts,people,slug,invitations}=useLoaderData<WorkspaceAccounts>();
  const clientLoginPath="/client/"+encodeURIComponent(slug)+"/login";
  return <main className="mx-auto max-w-3xl space-y-5">
    <h1 className="text-2xl font-semibold">Accounts &amp; invitations</h1>
    <section className="space-y-2 rounded-xl border p-4">
      <h2 className="font-semibold">Client sign-in link</h2>
      <p className="text-sm text-zinc-500">Share this link with clients who have a login for your organization.</p>
      <ClientPortalLink path={clientLoginPath}/>
    </section>
    <section className="space-y-3 rounded-xl border p-4">
      <h2 className="font-semibold">Invite to this organization</h2>
      <InvitationForm action="invite" contacts={contacts}/>
    </section>
    <InvitationHistory invitations={invitations}/>
    <details className="space-y-3"><summary className="cursor-pointer font-medium">Create a login manually</summary>
      <AccountForm contacts={contacts} clientLoginPath={clientLoginPath}/>
    </details>
    <h2 className="font-semibold">Workspace logins</h2>
    <p className="text-sm text-zinc-500">Assign each agent to a manager to include their work in that manager’s team dashboard.</p>
    <ul className="space-y-2">{people.map(person=><li className="rounded-lg border p-3" key={person.email}>
      <p>{person.full_name} · {person.email} · {person.role==="super_admin"?"Organization Admin":person.role}</p>
      {person.role==="client" && <ClientAccess accountId={person.account_id} enabled={person.enabled}/>}
      {person.role==="agent" && <ReportingManager agent={person} managers={people.filter(item=>item.role==="manager")}/>}
    </li>)}</ul>
  </main>;
}
