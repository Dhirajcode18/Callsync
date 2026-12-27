import {useState, type FormEvent} from "react";
import {Link} from "react-router-dom";
import {syncWorkspaceSession} from "@/lib/auth/client-session";

const field = "mt-1.5 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2.5 font-normal outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700";

export default function SignupPage() {
  const [slug,setSlug] = useState("");
  const [edited,setEdited] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  async function register(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...fields,action:"signup"}),
      });
      const result = await response.json();
      if (!response.ok || !result.session) throw Error(result.error || "Registration is unavailable.");
      syncWorkspaceSession(result.session);
      window.location.assign("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your organization.");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-zinc-50 px-4 py-8 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <section className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
        <Link to="/" className="inline-flex items-center gap-2 font-semibold"><img src="/callsync.png" alt="" className="h-8 w-8"/>CallSync</Link>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">Create your organization</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">You will be the first Admin. You can invite your team during setup.</p>
        <form onSubmit={register} className="mt-6 grid gap-4 text-sm font-medium">
          <label>Full name<input name="fullName" autoComplete="name" required minLength={2} maxLength={100} className={field}/></label>
          <label>Organization name<input name="companyName" autoComplete="organization" required minLength={2} maxLength={100} className={field}
            onChange={e=>{if (!edited) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,60).replace(/^-|-$/g,""));}}/></label>
          <label>Workspace URL name<input name="slug" value={slug} required minLength={2} maxLength={60}
            onChange={e=>{setEdited(true);setSlug(e.target.value.toLowerCase());}} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="acme-studio" className={field}/>
            <span className="mt-1 block text-xs font-normal text-zinc-500 dark:text-zinc-400">Use lowercase letters, numbers and single hyphens.</span>
          </label>
          <label>Work email<input type="email" name="email" autoComplete="email" required maxLength={254} className={field}/></label>
          <label>Password<input type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={256} placeholder="At least 12 characters" className={field}/></label>
          {error && <p role="alert" className="text-rose-600 dark:text-rose-400">{error}</p>}
          <button disabled={busy} className="rounded-lg bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy?"Creating organization...":"Create organization"}</button>
        </form>
        <p className="mt-5 text-center text-sm">Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">Sign in</Link></p>
      </section>
    </main>
  );
}

