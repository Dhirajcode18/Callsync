import {Link,useLoaderData,useParams,useSearchParams} from "react-router-dom";
import type {ClientPortalData} from "@/types/page-data";
import ClientSignOut from "../ClientSignOut";

const tabs=["Overview","Appointments","Support"];
export default function ClientPortal(){
  const {slug}=useParams<{slug:string}>();
  const {name,full_name,appointments,tickets}=useLoaderData<ClientPortalData>();
  const [params]=useSearchParams();
  const loginPath="/client/"+encodeURIComponent(slug!)+"/login";
  const tab=tabs.find(item=>item.toLowerCase()===params.get("tab")) ?? "Overview";
  return <main className="mx-auto max-w-3xl space-y-6 p-6">
    <header className="flex justify-between gap-4"><div><h1 className="text-2xl font-semibold">{name}</h1><p>Client portal</p></div><ClientSignOut loginPath={loginPath}/></header>
    <nav aria-label="Client portal" className="flex flex-wrap gap-2">{tabs.map(item=><Link key={item} to={"?tab="+item.toLowerCase()}
      aria-current={tab===item?"page":undefined} className="rounded-lg border px-3 py-2 aria-[current=page]:bg-indigo-600 aria-[current=page]:text-white">{item}</Link>)}</nav>
    {tab==="Overview"? <p>Welcome, {full_name}. View your appointments and support requests here.</p> :
      <ul className="space-y-3">
        {tab==="Appointments" ? appointments.map(row=><li key={row.id} className="rounded-xl border p-4">
          {row.provider} ? {new Date(row.starts_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST ? {row.cancelled_at?"Cancelled":"Booked"}
        </li>) : tickets.map(row=><li key={row.id} className="rounded-xl border p-4">{row.subject} ? {row.status}</li>)}
        {tab==="Appointments" && !appointments.length && <li>No appointments yet.</li>}
        {tab==="Support" && !tickets.length && <li>No support requests yet.</li>}
      </ul>}
  </main>;
}
