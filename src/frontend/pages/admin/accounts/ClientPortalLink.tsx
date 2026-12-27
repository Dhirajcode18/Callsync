"use client";

import { Link } from "react-router-dom";
import {useState} from "react";

export default function ClientPortalLink({path}:{path:string}){
  const [message,setMessage]=useState("");
  return <div className="text-sm">
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      <Link to={path} target="_blank" className="underline">Open client sign-in</Link>
      <button className="underline" type="button" onClick={async()=>{
        const url=new URL(path,window.location.origin).href;
        try{await navigator.clipboard.writeText(url);setMessage("Client sign-in link copied.");}
        catch{setMessage(url);}
      }}>Copy client sign-in link</button>
    </div>
    {message && <p className="mt-1 break-all" role="status">{message}</p>}
  </div>;
}
