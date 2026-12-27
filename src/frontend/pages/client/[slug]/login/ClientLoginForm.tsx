"use client";

import {useState} from "react";
import {Link} from "react-router-dom";
import {signInWithSession} from "@/lib/auth/client-session";

export default function ClientLoginForm({slug,portalPath}:{slug:string;portalPath:string}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const input="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700";
  return <form className="grid gap-4" onSubmit={async event=>{
    event.preventDefault();
    if(busy)return;
    const details=new FormData(event.currentTarget);
    setBusy(true);setError("");
    try{
      const result=await signInWithSession({
        role:"client",organization:slug,email:String(details.get("email")),password:String(details.get("password")),
      });
      if(!result.ok)throw Error(result.error);
      if(!result.portal)throw Error("Client sign-in is unavailable.");
      window.location.replace(portalPath);
    }catch(error){setError(error instanceof Error?error.message:"Could not sign in.");setBusy(false);}
  }}>
    <label className="text-sm">Email<input required className={input} type="email" name="email" autoComplete="username"/></label>
    <label className="text-sm">Password<input required className={input} type="password" name="password" autoComplete="current-password"/></label>
    <Link className="text-sm text-indigo-600 underline" to="/login?recover=1">Forgot password?</Link>
    {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    <button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50">{busy?"Signing in…":"Sign in"}</button>
  </form>;
}
