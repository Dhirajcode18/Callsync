"use client";

import { Link } from "react-router-dom";
import { useRouter } from "@/frontend/navigation";
import {useEffect, useState} from "react";
import {Check} from "lucide-react";
import {syncWorkspaceSession, type ClientSession} from "@/lib/auth/client-session";
import {useRevOSStore} from "@/store/revos-store";
import {roleNames} from "@/lib/auth/workspace-roles";
import type {UserRole} from "@/types/database";

type Settings = {choices: UserRole[]; session: ClientSession};
const descriptions = {
  super_admin:"Manage the workspace, team, and telephony settings.",
  manager:"Manage campaigns, reports, and team operations.",
  agent:"Work on your tasks, leads, conversations, and appointments.",
};

async function roleSettings(role?: UserRole): Promise<Settings> {
  const response = await fetch("/api/settings/role",role ? {
    method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({role}),
  } : {cache:"no-store"});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not load role settings.");
  return data;
}

export default function SettingsPage() {
  const workspace = useRevOSStore(state => state.organization);
  const router = useRouter();
  const [settings,setSettings] = useState<Settings>();
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState("");
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{
    let active = true;
    roleSettings().then(data=>{
      if (active) { setSettings(data); syncWorkspaceSession(data.session); setMessage(""); }
    }).catch(error=>{if(active)setMessage(error.message);});
    return ()=>{active=false;};
  },[attempt]);

  async function changeRole(role: UserRole) {
    setSaving(true); setMessage("");
    try {
      const updated = await roleSettings(role);
      syncWorkspaceSession(updated.session);
      setSettings(updated);
      setMessage(roleNames[role]+" tabs are now active.");
      router.refresh();
    } catch (error) {setMessage(error instanceof Error ? error.message : "Could not save your role.");}
    finally {setSaving(false);}
  }

  return <main className="mx-auto max-w-2xl space-y-5">
    <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="font-semibold">Workspace profile</h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-zinc-500">Business name</dt><dd>{workspace.name}</dd></div>
        <div><dt className="text-zinc-500">Workspace URL name</dt><dd>{workspace.slug}</dd></div>
      </dl>
    </section>
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="font-semibold">Workspace role</h2>
      {settings && settings.choices.length === 0 &&
        <p className="text-sm">{roleNames[settings.session.role]}</p>}
      {settings && settings.choices.length > 0 && <fieldset disabled={saving} className="space-y-2">
        <legend className="sr-only">Active workspace role</legend>
        <p className="text-sm text-zinc-500">Preview a workspace role in the local test account.</p>
        {settings.choices.map(role=>{
          const selected = role === settings.session.role;
          return <label key={role} className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 has-checked:border-indigo-500 dark:border-zinc-700">
            <input type="radio" name="workspace-role" value={role} checked={selected} onChange={()=>changeRole(role)} className="accent-indigo-600"/>
            <span className="flex-1"><strong className="block text-sm">{roleNames[role]}</strong><span className="text-xs text-zinc-500">{descriptions[role]}</span></span>
            {selected && <Check size={16} aria-hidden className="text-indigo-600"/>}
          </label>;
        })}
      </fieldset>}
      {!settings && !message && <p role="status" className="text-sm">Loading role…</p>}
      <p role="status" className="text-sm">{saving ? "Updating tabs…" : message}</p>
      {!settings && message && <button onClick={()=>setAttempt(n=>n+1)} className="text-sm underline">Retry</button>}
      {settings && <Link className="text-sm font-semibold text-indigo-600" to={settings.session.role === "agent" ? "/dashboard/agent" : "/dashboard"}>Open dashboard →</Link>}
    </section>
  </main>;
}
