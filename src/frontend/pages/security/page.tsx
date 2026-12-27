"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Users } from "lucide-react";
import { MarketingShell } from "@/components/marketing/MarketingShell";

const SECURITY_TABS = {
  rls: {
    label: "Data Isolation & RLS",
    title: "Strict Multi-Tenant PostgreSQL Row-Level Security",
    points: [
      "Every business table carries org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE.",
      "Session org_id is derived exclusively on the server via verifySession() — client-supplied org_id is never trusted.",
      "Public webhook endpoints validate orgSlug and optional x-webhook-secret before invoking admin DAL operations.",
    ],
  },
  rbac: {
    label: "RBAC & Auth",
    title: "Role-Based Access Control Across Every Route",
    points: [
      "Three enforced workspace roles: super_admin, manager, and agent.",
      "Route proxy (src/proxy.ts) blocks agent access to /settings/team and /settings/telephony.",
      "Server Actions verify active session + role authorization via requireRole() before mutating data.",
    ],
  },
  webhooks: {
    label: "Telephony & Webhooks",
    title: "Signed Webhooks & Resilient Background Execution",
    points: [
      "Meta WhatsApp Cloud API hub verification and delivery status tracking.",
      "Twilio Voice capability tokens scoped strictly to verified active agents.",
      "Idempotent background job runner ensures webhooks acknowledge in < 500ms.",
    ],
  },
} as const;

export default function SecurityPage() {
  const [tab, setTab] = useState<keyof typeof SECURITY_TABS>("rls");
  const current = SECURITY_TABS[tab];

  return (
    <MarketingShell>
      <div className="mx-auto max-w-5xl px-5 py-16 space-y-10">
        <div className="space-y-3">
          <span className="font-mono text-[11px] uppercase text-indigo-600">[ SECURITY &amp; ARCHITECTURE ]</span>
          <h1 className="text-4xl font-bold tracking-tight">Zero-trust multi-tenancy built into the database layer.</h1>
          <p className="max-w-2xl text-sm text-zinc-500">
            CallSync isolates customer records, call recordings, and WhatsApp threads at the PostgreSQL engine level.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(SECURITY_TABS) as Array<keyof typeof SECURITY_TABS>).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                tab === k
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-zinc-200/80 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-[#111215] dark:text-zinc-300"
              }`}
            >
              {SECURITY_TABS[k].label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 space-y-5 dark:border-zinc-800 dark:bg-[#111215]">
          <div className="flex items-center gap-2 text-indigo-600">
            {tab === "rls" ? <Lock className="h-5 w-5" /> : tab === "rbac" ? <Users className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">{current.title}</h2>
          </div>

          <ul className="space-y-3">
            {current.points.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Sign up <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </MarketingShell>
  );
}
