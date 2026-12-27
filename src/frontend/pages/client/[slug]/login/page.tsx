import {useLoaderData,useParams} from "react-router-dom";
import ClientLoginForm from "./ClientLoginForm";

export default function ClientLogin(){
  const {slug}=useParams<{slug:string}>();
  const organization=useLoaderData<{name:string;access_enabled:boolean}>();
  const portalPath="/client/"+encodeURIComponent(slug!);
  return <main className="mx-auto flex min-h-screen max-w-md items-center px-5 py-12">
    <section className="w-full space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-8">
      <header><p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">Client portal</p>
        <h1 className="mt-2 text-2xl font-semibold">{organization.name}</h1>
        <p className="mt-2 text-sm text-zinc-500">Sign in to view your appointments and support requests.</p></header>
      {organization.access_enabled ? <ClientLoginForm slug={slug!} portalPath={portalPath}/> :
        <p role="status" className="text-sm">This portal is suspended. Contact {organization.name} for help.</p>}
    </section>
  </main>;
}
