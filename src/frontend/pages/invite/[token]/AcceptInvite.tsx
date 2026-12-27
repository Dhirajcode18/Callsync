import { ArrowRight, CircleCheck, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { syncWorkspaceSession } from "@/lib/auth/client-session";

const input = "h-12 w-full rounded-xl border border-slate-300 bg-transparent pl-11 pr-3 text-base outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 sm:text-sm dark:border-zinc-700";
const action = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 disabled:opacity-60";
const icon = "pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400";
const muted = "text-sm leading-6 text-slate-600 dark:text-zinc-300";
const panel = "min-w-0 self-center px-6 py-7 sm:p-10 lg:p-12";

type Props = {token: string; invite: {name: string; email: string; role: string}};

export default function AcceptInvite({ token, invite }: Props) {
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{loginPath?: string; role: string}>();

  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get("name") ?? "").trim();
    if (!name) {
      setError("Enter your full name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({name, password: fields.get("password"), action: "accept", token}),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not accept the invitation. Please try again.");
        return;
      }
      form.reset();
      setDone({loginPath: data.loginPath, role: data.role});
      if (data.session) syncWorkspaceSession(data.session);
    } catch {
      setError("Could not reach CallSync. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return (
    <section className={panel} role="status">
      <CircleCheck className="mb-5 size-12 text-emerald-600" aria-hidden="true" />
      <h1 className="text-3xl font-bold tracking-tight [overflow-wrap:anywhere]">Welcome to {invite.name}</h1>
      {done.loginPath ? <>
        <p className={muted + " mb-7 mt-3"}>Your account is ready. Sign in with your email and the password you just created.</p>
        <Link className={action} to={done.loginPath}>Sign in as {done.role} <ArrowRight className="size-4" /></Link>
      </> : <>
        <p className={muted + " mb-7 mt-3"}>You’re signed in. Your dashboard is ready.</p>
        <Link className={action} replace reloadDocument to="/dashboard">Continue as {done.role} <ArrowRight className="size-4" /></Link>
      </>}
    </section>
  );

  return (
    <section className={panel}>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Join organization</h1>
      <p className={muted + " mt-2"}>Set up your account to accept this invitation.</p>
      <form className="mt-6 grid gap-5" onSubmit={accept}>
        <div>
          <label className="text-sm font-semibold" htmlFor="invite-email">Invited email</label>
          <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            <Mail className="size-[18px] shrink-0 text-slate-400" aria-hidden="true" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{invite.email}</span>
          </div>
          <input id="invite-email" type="email" autoComplete="username" value={invite.email} readOnly className="sr-only" tabIndex={-1} />
        </div>
        <div>
          <label className="text-sm font-semibold" htmlFor="invite-name">Full name</label>
          <div className="relative mt-2">
            <UserRound aria-hidden="true" className={icon} />
            <input id="invite-name" name="name" autoComplete="name" required maxLength={100} placeholder="Enter your full name" className={input} />
          </div>
        </div>
        <div>
          <label className="text-sm font-semibold" htmlFor="invite-password">Create password</label>
          <div className="relative mt-2">
            <LockKeyhole aria-hidden="true" className={icon} />
            <input id="invite-password" name="password" type={visible ? "text" : "password"} required minLength={12} maxLength={256}
              aria-describedby="password-help" autoComplete="new-password" placeholder="Create a password" className={input + " pr-12"} />
            <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}
              className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-slate-500 hover:text-indigo-600 dark:text-zinc-300">
              {visible ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
            </button>
          </div>
          <p id="password-help" className="mt-2 text-xs text-slate-500 dark:text-zinc-400">Use at least 12 characters.</p>
        </div>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950 dark:text-rose-200">{error}</p>}
        <button type="submit" disabled={busy} className={action}>
          {busy ? <><LoaderCircle className="size-4 animate-spin" />Joining…</> : <>Join organization <ArrowRight className="size-4" /></>}
        </button>
      </form>
    </section>
  );
}
