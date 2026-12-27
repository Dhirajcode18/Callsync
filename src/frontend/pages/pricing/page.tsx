"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { MarketingShell } from "@/components/marketing/MarketingShell";

const TIERS = [
  {
    id: "starter",
    name: "Starter",
    desc: "For lean sales teams unifying contacts, pipeline, and WhatsApp.",
    monthly: 1899,
    annual: 1499,
    features: ["Up to 5 seats", "Kanban & Table CRM", "Shared WhatsApp Inbox", "10-Category Reports"],
    cta: "Start Starter Free",
  },
  {
    id: "growth",
    name: "Growth",
    desc: "For scaling revenue teams adding cloud calling and automation.",
    monthly: 3499,
    annual: 2799,
    popular: true,
    features: ["Up to 25 seats", "WebRTC Softphone + DIDs", "Gemini Call Summaries", "No-Code Workflows"],
    cta: "Start Growth Free",
  },
  {
    id: "scale",
    name: "Scale",
    desc: "For high-volume dialer floors with predictive calling and IVR.",
    monthly: 5999,
    annual: 4799,
    features: ["Unlimited workflows", "Predictive & Progressive Dialer", "Listen / Whisper / Barge", "Visual IVR Builder"],
    cta: "Start Scale Free",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    desc: "Dedicated VPC / custom SLA, SSO SAML, and onboarding engineers.",
    monthly: null,
    annual: null,
    features: ["Custom seat volume", "Dedicated Postgres / VPC", "Custom API Rate Limits", "24/7 Solutions Architect"],
    cta: "Book a demo",
  },
];

const COMPARISON_ROWS = [
  { feature: "Kanban & Data Table Leads", category: "CRM", starter: "✓", growth: "✓", scale: "✓", enterprise: "✓" },
  { feature: "3-Column Customer 360°", category: "CRM", starter: "✓", growth: "✓", scale: "✓", enterprise: "✓" },
  { feature: "WebRTC Browser Softphone", category: "Telephony & AI", starter: "—", growth: "✓", scale: "✓", enterprise: "✓" },
  { feature: "Listen / Whisper / Barge", category: "Telephony & AI", starter: "—", growth: "Manager", scale: "✓", enterprise: "✓" },
  { feature: "Deepgram + Gemini AI Summaries", category: "Telephony & AI", starter: "—", growth: "✓", scale: "✓", enterprise: "Custom" },
  { feature: "No-Code Workflow Rules", category: "Automation", starter: "3 rules", growth: "25 rules", scale: "Unlimited", enterprise: "Unlimited" },
  { feature: "Inbound Lead Webhooks", category: "Automation", starter: "✓", growth: "✓", scale: "✓", enterprise: "✓" },
];

const FAQS = [
  {
    q: "Can we switch between Monthly and Annual billing later?",
    a: "Yes. You can upgrade, downgrade, or switch billing cycles anytime from your Workspace Billing settings.",
  },
  {
    q: "Do we need Twilio or Meta keys to test CallSync?",
    a: "No. Every module ships with a deterministic local/demo fallback so you can test calling, WhatsApp inbox, and workflows immediately before connecting live keys.",
  },
  {
    q: "How is multi-tenant data isolated?",
    a: "Every business table enforces strict org_id PostgreSQL Row-Level Security (RLS) verified on the server session.",
  },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);
  const [demoOpen, setDemoOpen] = useState(false);
  const [compFilter, setCompFilter] = useState<"All" | "CRM" | "Telephony & AI" | "Automation">("All");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const visibleRows =
    compFilter === "All"
      ? COMPARISON_ROWS
      : COMPARISON_ROWS.filter((r) => r.category === compFilter);

  return (
    <MarketingShell demoModalExternalOpen={demoOpen} setDemoModalExternalOpen={setDemoOpen}>
      <div className="mx-auto max-w-6xl px-5 py-16 space-y-16">
        {/* Header & Billing Toggle */}
        <div className="text-center space-y-5">
          <span className="font-mono text-[11px] uppercase text-indigo-600">[ PRICING ]</span>
          <h1 className="text-4xl font-bold tracking-tight">Transparent pricing that scales with your floor.</h1>
          <p className="mx-auto max-w-xl text-sm text-zinc-500">
            Replace separate CRM, dialer, WhatsApp BSP, and automation subscriptions with one unified seat price.
          </p>

          <div className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-white p-1 text-xs dark:border-zinc-800 dark:bg-[#111215]">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`rounded-full px-4 py-1.5 font-medium cursor-pointer ${
                !annual ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-500"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`rounded-full px-4 py-1.5 font-medium cursor-pointer ${
                annual ? "bg-indigo-600 text-white" : "text-zinc-500"
              }`}
            >
              Annual (Save 20%)
            </button>
          </div>
        </div>

        {/* 4 Tiers */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => {
            const price = annual ? tier.annual : tier.monthly;
            return (
              <div
                key={tier.id}
                className={`rounded-2xl border p-6 flex flex-col justify-between space-y-6 bg-white dark:bg-[#111215] ${
                  tier.popular
                    ? "border-indigo-600 ring-1 ring-indigo-600/20"
                    : "border-zinc-200/80 dark:border-zinc-800"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold">{tier.name}</h2>
                    {tier.popular && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500">{tier.desc}</p>
                  <div className="pt-1">
                    {price !== null ? (
                      <p className="font-mono text-3xl font-bold tabular-nums">
                        ₹{price.toLocaleString("en-IN")}
                        <span className="text-xs font-normal text-zinc-400"> /seat/mo</span>
                      </p>
                    ) : (
                      <p className="text-2xl font-bold">Custom</p>
                    )}
                  </div>
                  <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-300 pt-2">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {tier.id === "enterprise" ? (
                  <button
                    type="button"
                    onClick={() => setDemoOpen(true)}
                    className="w-full rounded-lg border border-zinc-200/80 py-2 text-xs font-semibold hover:bg-zinc-50 dark:border-zinc-700 cursor-pointer"
                  >
                    {tier.cta}
                  </button>
                ) : (
                  <Link
                    to="/signup"
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                      tier.popular
                        ? "bg-indigo-600 text-white hover:bg-indigo-700"
                        : "border border-zinc-200/80 hover:bg-zinc-50 dark:border-zinc-700"
                    }`}
                  >
                    Sign up <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* Interactive Feature Comparison */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Feature Comparison</h2>
            <div className="flex flex-wrap gap-1.5">
              {(["All", "CRM", "Telephony & AI", "Automation"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCompFilter(cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                    compFilter === cat
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      : "border-zinc-200/80 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#111215]">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th className="px-4 py-3">Capability</th>
                  <th className="px-4 py-3">Starter</th>
                  <th className="px-4 py-3">Growth</th>
                  <th className="px-4 py-3">Scale</th>
                  <th className="px-4 py-3">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {visibleRows.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-4 py-3 font-medium">{row.feature}</td>
                    <td className="px-4 py-3 font-mono">{row.starter}</td>
                    <td className="px-4 py-3 font-mono">{row.growth}</td>
                    <td className="px-4 py-3 font-mono">{row.scale}</td>
                    <td className="px-4 py-3 font-mono">{row.enterprise}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ Accordion */}
        <div className="mx-auto max-w-3xl space-y-3">
          <h2 className="text-lg font-bold text-center mb-4">Frequently Asked Questions</h2>
          {FAQS.map((faq, idx) => (
            <div
              key={faq.q}
              className="rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#111215]"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-semibold cursor-pointer"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-zinc-400 transition-transform ${
                    openFaq === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="px-5 pb-4 text-xs text-zinc-500 leading-relaxed">{faq.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </MarketingShell>
  );
}
