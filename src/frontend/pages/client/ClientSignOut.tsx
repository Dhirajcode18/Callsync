"use client";
import {signOutClientSession} from "@/lib/auth/client-session";
import {useState} from "react";
export default function ClientSignOut({loginPath}:{loginPath:string}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  return <div><button className="underline" disabled={busy} onClick={async()=>{
    setBusy(true);setError(false);
    try{await signOutClientSession();window.location.replace(loginPath);}
    catch{setError(true);setBusy(false);}
  }}>{busy?"Signing out…":"Sign out"}</button>
    {error && <p role="alert" className="text-sm">Sign-out failed. Try again.</p>}</div>;
}
