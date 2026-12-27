import { Building2, MailX, ShieldCheck } from "lucide-react";
import { useLoaderData, useParams } from "react-router-dom";
import AcceptInvite from "./AcceptInvite";

type Invitation = { name: string; email: string; role: string };

function InvitationArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 260 154" className="mx-auto hidden w-full max-w-60 md:block">
      <defs>
        <linearGradient id="fold" x2="0.8" y2="1">
          <stop stopColor="#b9c5ff" /><stop offset="1" stopColor="#8994ff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="#e0e7ff" opacity=".25">
        <ellipse cx="130" cy="84" rx="122" ry="41" transform="rotate(-18 130 84)" />
        <ellipse cx="130" cy="84" rx="105" ry="56" transform="rotate(16 130 84)" />
      </g>
      <g transform="rotate(-7 130 80)">
        <path fill="#8582f9" d="M62 62 122 17Q130 11 138 17L198 62V129Q198 137 190 137H70Q62 137 62 129Z" />
        <rect x="78" y="30" width="104" height="96" rx="9" fill="#fff" />
        <circle cx="130" cy="56" r="15" fill="#e1e7ff" />
        <path d="m123 56 5 5 9-10" fill="none" stroke="#5644e5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
        <path d="M102 81h56m-46 9h36" stroke="#d6dbf9" strokeWidth="5" strokeLinecap="round" />
        <path fill="url(#fold)" d="m62 62 68 46 68-46v67q0 8-8 8H70q-8 0-8-8Z" />
        <path fill="#d4dcff" d="m64 134 59-39q7-5 14 0l59 39q-2 3-7 3H71q-5 0-7-3" />
      </g>
      <path fill="#85f3db" d="m211 15 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" />
      <path fill="#fff" d="m40 50 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
      <circle cx="227" cy="103" r="3" fill="#becaff" />
    </svg>
  );
}

export default function InvitePage() {
  const { token } = useParams<{token: string}>();
  const invite = useLoaderData<Invitation | null>();
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f3f5fc] px-4 py-6 text-slate-950 sm:px-8 dark:bg-zinc-950 dark:text-white">
      <title>Organization invitation | CallSync</title>
      <meta name="robots" content="noindex, nofollow" />
      <div className="w-full max-w-[920px]">
        <div className="mb-5 flex items-center justify-center gap-2 text-xl font-bold tracking-tight md:mb-7">
          <img src="/callsync.png" alt="" className="size-9 object-contain" />CallSync
        </div>
        {invite && token ? (
          <div className="grid overflow-hidden rounded-3xl bg-white shadow-[0_18px_60px_-24px_rgba(35,39,104,0.28)] ring-1 ring-slate-200/80 md:grid-cols-[40%_60%] dark:bg-zinc-900 dark:ring-zinc-800">
            <aside className="flex min-w-0 flex-col justify-center gap-7 bg-linear-to-br from-[#312585] via-[#4b3ad7] to-[#6357ef] p-6 text-white md:px-8 md:py-12">
              <InvitationArt />
              <div className="text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-100">Invited by</p>
                <h2 className="mt-2 flex items-center justify-center gap-2 text-2xl font-bold tracking-tight md:text-3xl">
                  <Building2 aria-hidden="true" className="size-6 shrink-0 text-indigo-200" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{invite.name}</span>
                </h2>
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium ring-1 ring-white/25">
                  <ShieldCheck aria-hidden="true" className="size-4" />{invite.role}
                </p>
              </div>
            </aside>
            <AcceptInvite key={token} token={token} invite={invite} />
          </div>
        ) : (
          <section className="mx-auto max-w-md rounded-3xl bg-white p-9 text-center shadow-sm dark:bg-zinc-900">
            <MailX aria-hidden="true" className="mx-auto size-10 text-indigo-500" />
            <h1 className="mt-5 text-2xl font-bold">Invitation unavailable</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-zinc-300">This link may have expired or already been used. Ask your organization for a new invitation.</p>
          </section>
        )}
      </div>
    </main>
  );
}
