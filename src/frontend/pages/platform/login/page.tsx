
import {Link,useLocation,useSearchParams} from "react-router-dom";
import {useState,type FormEvent} from "react";

const field="mt-1.5 block w-full rounded-lg border border-slate-300 p-2.5";
function Recovery({reset}:{reset:boolean}){
  const token=useLocation().hash.slice(1);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const invalid=reset && !/^[A-Za-z0-9_-]{43}$/.test(token);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    const form=event.currentTarget;
    const data=new FormData(form);
    const email=String(data.get("email")).trim().toLowerCase();
    const password=data.get("password");
    if(reset && password!==data.get("confirm"))return setError("The passwords must match.");
    if(!reset && import.meta.env.DEV && email==="you@example.com"){
      setMessage("This example address cannot receive email. In the project folder, run node scripts/local-platform-reset.mjs and open the private link printed in your terminal.");
      return;
    }
    setBusy(true);
    setError("");
    try{
      const res=await fetch("/api/platform/password-reset",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(reset?{action:"reset",token,password}:{action:"request",email})});
      const result=await res.json();
      if(!res.ok){setError(result.error);return;}
      form.reset();
      if(reset)window.history.replaceState(window.history.state,"","/platform/reset");
      setMessage(reset?"Password updated. Sign in with your new password.":result.message);
    }catch{setError("Could not reach CallSync. Please try again.");}
    finally{setBusy(false);}
  }
  return <div className="mx-auto grid w-full max-w-sm gap-5">
    <h2 className="text-2xl font-semibold">{reset?"Reset Super Admin password":"Forgot your Super Admin password?"}</h2>
    {message ? <p role="status" className="break-words rounded-xl bg-indigo-50 p-4 text-sm leading-6 text-indigo-900">{message}</p> :
      invalid ? <p role="alert">This link is invalid. Open the full link or request a new one.</p> :
      <form className="grid gap-5 text-sm font-medium" onSubmit={submit}>
        {reset ? <>
          <label>New password<input type="password" name="password" autoComplete="new-password" className={field} minLength={12} maxLength={256} required/>
            <span className="mt-1 block text-xs text-slate-500">Use at least 12 characters.</span></label>
          <label>Confirm new password<input type="password" name="confirm" autoComplete="new-password" className={field} minLength={12} maxLength={256} required/></label>
        </> : <>
          <p className="font-normal leading-6 text-slate-600">Enter the email you use for the platform console. We’ll send a one-time link to reset your password.</p>
          <label>Platform email<input type="email" name="email" autoComplete="username" maxLength={254} required className={field}/></label>
        </>}
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        <button disabled={busy} className="rounded-lg bg-indigo-600 p-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
          {busy?"Please wait…":reset?"Update password":"Send reset link"}
        </button>
      </form>}
    {reset && !message && <Link className="text-sm text-indigo-700" to="/platform/login?recover=1">Request a new link</Link>}
    <Link className="text-sm font-semibold text-indigo-700 hover:underline" to="/platform/login">Back to Super Admin sign in</Link>
  </div>;
}

export default function PlatformLogin(){
  const [params]=useSearchParams();
  const error=params.get("error");
  const reset=useLocation().pathname==="/platform/reset";
  return <main className="grid min-h-screen bg-white text-slate-900 lg:grid-cols-2">
    <section className="flex flex-col justify-between bg-slate-950 px-7 py-8 text-white sm:p-12">
      <div className="flex items-center gap-3"><img src="/callsync.png" alt="" className="h-11 w-11" />
        <div><p className="font-semibold">CallSync</p><p className="text-xs text-slate-400">Platform console</p></div></div>
      <div className="my-10 max-w-md"><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Platform Super Admin</h1>
        <p className="mt-4 text-slate-300">Manage organizations, account access, and service permissions across CallSync.</p></div>
    </section>
    <section className="flex items-center px-7 py-12 sm:px-12">
      {reset || params.has("recover") ? <Recovery reset={reset}/> :
      <form action="/api/platform" method="post" className="mx-auto grid w-full max-w-sm gap-5">
        <input type="hidden" name="action" value="login"/>
        <h2 className="text-2xl font-semibold">Sign in to the console</h2>
        <label className="text-sm font-medium">Platform email<input className="mt-1.5 block w-full rounded-lg border border-slate-300 p-2.5" type="email" name="email" required autoComplete="username"/></label>
        <label className="text-sm font-medium">Password<input className="mt-1.5 block w-full rounded-lg border border-slate-300 p-2.5" type="password" name="password" required autoComplete="current-password"/></label>
        <Link to="/platform/login?recover=1" className="-mt-2 justify-self-end text-sm font-semibold text-indigo-700 hover:underline">Forgot password?</Link>
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Check your platform email and password.</p>}
        <button className="rounded-lg bg-indigo-600 p-2.5 font-semibold text-white hover:bg-indigo-700">Sign in</button>
      </form>}
    </section>
  </main>;
}
