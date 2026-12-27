"use client";

export default function AccessButton({enabled, label}:{enabled:boolean;label:string}){
  return <button type="submit"
    className={enabled?"rounded-md bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100":"rounded-md bg-rose-50 px-3 py-1.5 text-sm font-semibold text-rose-800 hover:bg-rose-100"}
    onClick={event=>{if(!enabled && !window.confirm("Revoke access for "+label+" and end active logins?"))event.preventDefault();}}>
    {enabled?"Restore access":"Revoke access"}
  </button>;
}
