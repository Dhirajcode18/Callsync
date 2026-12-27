"use client";

import { useRouter } from "@/frontend/navigation";
import {useState} from "react";

export default function ClientAccess({accountId,enabled}:{accountId:string;enabled:boolean}){
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  return <div className="flex flex-wrap items-center gap-3 text-sm">
    <span>{enabled?"Active":"Suspended"}</span>
    <button disabled={busy} className="underline" onClick={async()=>{
      if(enabled && !window.confirm("Revoke this client’s access and end their active sessions?"))return;
      setBusy(true);setMessage("");
      try{
        const response=await fetch("/api/settings/accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({accountId,enabled:!enabled})});
        if(!response.ok){const data=await response.json();throw Error(data.error);}
        setMessage(enabled?"Access revoked.":"Access restored.");router.refresh();
      }catch(error){setMessage(error instanceof Error?error.message:"Could not change access.");}
      finally{setBusy(false);}
    }}>{enabled?"Revoke access":"Restore access"}</button>
    {message && <p role="status">{message}</p>}
  </div>;
}
