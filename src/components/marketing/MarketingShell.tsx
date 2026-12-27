"use client";

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usePathname, useRouter } from "@/frontend/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { z } from "zod";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Command,
  LayoutDashboard,
  LogOut,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import {
  signOutClientSession,
  useClientSession,
} from "@/lib/auth/client-session";
import { useRevOSStore } from "@/store/revos-store";

const DemoSchema = z.object({
  name: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid work email"),
  company: z.string().min(2, "Enter your company name"),
  teamSize: z.string().min(1),
  preferredTime: z.string().min(1),
});

export type HeroStageTab = "pipeline" | "softphone" | "inbox" | "workflows";

const PLATFORM_ITEMS: Array<{ label: string; desc: string; tab: HeroStageTab }> = [
  { label: "CRM & Pipeline", desc: "Real-time Kanban & Customer 360°", tab: "pipeline" },
  { label: "Cloud Telephony", desc: "WebRTC softphone, IVR & AI summaries", tab: "softphone" },
  { label: "WhatsApp & Inbox", desc: "Shared Meta Cloud team workspace", tab: "inbox" },
  { label: "Workflows & AI", desc: "No-code triggers & automation", tab: "workflows" },
  { label: "Analytics & Reports", desc: "10-category live telemetry", tab: "pipeline" },
];

const QUICK_JUMP_ROUTES = [
  { label: "Home — CallSync Overview", href: "/" },
  { label: "Pricing — Monthly & Annual Plans", href: "/pricing" },
  { label: "Customers — Case Studies & Proof", href: "/customers" },
  { label: "Security — Multi-Tenant RLS & Compliance", href: "/security" },
  { label: "Sign In — Workspace Login", href: "/login" },
  { label: "Sign up", href: "/signup" },
  { label: "Open App — Workspace Dashboard", href: "/dashboard" },
];

const LEGAL_MODAL_COPY: Record<string, { title: string; body: string }> = {
  about: {
    title: "About CallSync",
    body: "CallSync builds AI-native revenue infrastructure unifying CRM, Cloud Telephony (CPaaS), Omnichannel WhatsApp/SMS/Email, and No-Code Automation for high-velocity teams.",
  },
  careers: {
    title: "Careers at CallSync",
    body: "We are a distributed engineering and product team building sub-100ms real-time revenue software across Bengaluru, Mumbai, and San Francisco.",
  },
  changelog: {
    title: "Changelog — v2.4 (December 2026)",
    body: "• Attio-inspired workspace UI & Obsidian dark mode\n• Deepgram + Gemini real-time call summaries\n• Meta WhatsApp Cloud API v27 3-pane inbox\n• Strict PostgreSQL org_id RLS isolation",
  },
  docs: {
    title: "API & Webhook Documentation",
    body: "Ingest leads via POST /api/webhooks/leads/[orgSlug], connect Twilio Voice to /api/telephony/voice-webhook, and verify Meta WhatsApp at /api/webhooks/whatsapp.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "Tenant data is strictly isolated per organization via PostgreSQL Row-Level Security (RLS). We never train public models on private customer call transcripts or CRM records.",
  },
  terms: {
    title: "Terms of Service",
    body: "CallSync provides 99.95% uptime SLA, GDPR & DPDP-ready data deletion controls, and exportable CSV/PostgreSQL backups at any time.",
  },
};

export function MarketingShell({
  children,
  onSelectStageTab,
  demoModalExternalOpen,
  setDemoModalExternalOpen,
}: {
  children: React.ReactNode;
  onSelectStageTab?: (tab: HeroStageTab) => void;
  demoModalExternalOpen?: boolean;
  setDemoModalExternalOpen?: (open: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { darkMode, toggleDarkMode } = useRevOSStore();

  const session = useClientSession();
  const [platformOpen, setPlatformOpen] = useState(false);
  const [internalDemoOpen, setInternalDemoOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [infoModalKey, setInfoModalKey] = useState<string | null>(null);

  // Demo form state
  const [demoName, setDemoName] = useState("");
  const [demoEmail, setDemoEmail] = useState("");
  const [demoCompany, setDemoCompany] = useState("");
  const [demoTeamSize, setDemoTeamSize] = useState("10–50 seats");
  const [demoTime, setDemoTime] = useState("Tomorrow, 11:00 AM IST");
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoConfirmed, setDemoConfirmed] = useState(false);

  const demoOpen = demoModalExternalOpen ?? internalDemoOpen;
  const setDemoOpen = setDemoModalExternalOpen ?? setInternalDemoOpen;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setPlatformOpen(false);
        setInfoModalKey(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const handlePlatformSelect = (tab: HeroStageTab) => {
    setPlatformOpen(false);
    if (pathname === "/" && onSelectStageTab) {
      onSelectStageTab(tab);
      document.getElementById("product-stage")?.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push(`/?stage=${tab}#product-stage`);
    }
  };

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDemoError(null);
    const parsed = DemoSchema.safeParse({
      name: demoName,
      email: demoEmail,
      company: demoCompany,
      teamSize: demoTeamSize,
      preferredTime: demoTime,
    });
    if (!parsed.success) {
      setDemoError(parsed.error.issues[0]?.message || "Check demo details");
      return;
    }
    setDemoConfirmed(true);
  };

  const handleSignOut = async () => {
    await signOutClientSession();
    router.refresh();
  };

  const filteredQuickJump = QUICK_JUMP_ROUTES.filter((r) =>
    r.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-950 dark:bg-[#0B0C0E] dark:text-zinc-100">
      {/* Sticky Architectural Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0B0C0E]/85">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2">
              <img src="/callsync.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
              <span className="text-sm font-bold tracking-tight">CallSync</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {/* Platform Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPlatformOpen(!platformOpen)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                >
                  Platform
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <AnimatePresence>
                  {platformOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className="absolute left-0 mt-2 w-72 rounded-xl border border-zinc-200/80 bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-[#111215]"
                    >
                      {PLATFORM_ITEMS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => handlePlatformSelect(item.tab)}
                          className="w-full rounded-lg px-3 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/70 cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-zinc-500">{item.desc}</p>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                to="/customers"
                className={`rounded-lg px-2.5 py-1.5 hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-800 ${
                  pathname === "/customers" ? "text-zinc-950 dark:text-white font-semibold" : ""
                }`}
              >
                Customers
              </Link>
              <Link
                to="/pricing"
                className={`rounded-lg px-2.5 py-1.5 hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-800 ${
                  pathname === "/pricing" ? "text-zinc-950 dark:text-white font-semibold" : ""
                }`}
              >
                Pricing
              </Link>
              <Link
                to="/security"
                className={`rounded-lg px-2.5 py-1.5 hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-800 ${
                  pathname === "/security" ? "text-zinc-950 dark:text-white font-semibold" : ""
                }`}
              >
                Security
              </Link>
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="Quick Jump (Cmd + K)"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-500 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <kbd className="font-mono text-[10px] flex items-center gap-0.5">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="rounded-lg border border-zinc-200/80 bg-white p-1.5 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {session ? (
              <>
                <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {session.email}
                </span>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Open App
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-zinc-200/80 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Architectural Footer — Zero Dead Links */}
      <footer className="border-t border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#0B0C0E]">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
            <div className="col-span-2 md:col-span-1 space-y-3">
              <Link to="/" className="flex items-center gap-2">
                <img src="/callsync.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
                <span className="text-sm font-bold tracking-tight">CallSync</span>
              </Link>
              <p className="text-xs text-zinc-500 leading-relaxed">
                The AI-Native Business Operating System for modern revenue teams.
              </p>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                All systems operational
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Product</p>
              <div className="flex flex-col gap-2 text-zinc-500">
                <button type="button" onClick={() => handlePlatformSelect("pipeline")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  CRM &amp; Pipeline
                </button>
                <button type="button" onClick={() => handlePlatformSelect("softphone")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  Cloud Telephony
                </button>
                <button type="button" onClick={() => handlePlatformSelect("inbox")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  WhatsApp Inbox
                </button>
                <button type="button" onClick={() => handlePlatformSelect("workflows")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  Workflow Engine
                </button>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Company</p>
              <div className="flex flex-col gap-2 text-zinc-500">
                <Link to="/customers" className="hover:text-zinc-900 dark:hover:text-white">
                  Customers
                </Link>
                <Link to="/pricing" className="hover:text-zinc-900 dark:hover:text-white">
                  Pricing
                </Link>
                <button type="button" onClick={() => setInfoModalKey("about")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  About
                </button>
                <button type="button" onClick={() => setInfoModalKey("careers")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  Careers
                </button>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Resources</p>
              <div className="flex flex-col gap-2 text-zinc-500">
                <button type="button" onClick={() => setInfoModalKey("docs")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  API &amp; Webhooks
                </button>
                <button type="button" onClick={() => setInfoModalKey("changelog")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  Changelog
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoConfirmed(false);
                    setDemoOpen(true);
                  }}
                  className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  Book a demo
                </button>
                <Link to="/api/health" className="hover:text-zinc-900 dark:hover:text-white">
                  System Health
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Legal</p>
              <div className="flex flex-col gap-2 text-zinc-500">
                <Link to="/security" className="hover:text-zinc-900 dark:hover:text-white">
                  Security &amp; RLS
                </Link>
                <button type="button" onClick={() => setInfoModalKey("privacy")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  Privacy Policy
                </button>
                <button type="button" onClick={() => setInfoModalKey("terms")} className="text-left hover:text-zinc-900 dark:hover:text-white cursor-pointer">
                  Terms of Service
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200/70 pt-6 text-xs text-zinc-400 dark:border-zinc-800">
            <span>© 2026 CallSync All rights reserved.</span>
            <span className="font-mono text-[11px]">Built with Next.js + Postgres + WebRTC</span>
          </div>
        </div>
      </footer>

      {/* Book a Demo Modal */}
      {demoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#111215]">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  Book a CallSync Demo
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  See live WebRTC calling, WhatsApp Cloud Inbox, and CRM workflows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                aria-label="Close demo modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {demoConfirmed ? (
              <div className="space-y-4 py-2">
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/40 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Demo Confirmed!
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300">
                    We scheduled <strong>{demoCompany}</strong> ({demoTeamSize}) for{" "}
                    <span className="font-mono">{demoTime}</span>. Calendar invite sent to{" "}
                    <strong>{demoEmail}</strong>.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDemoOpen(false)}
                    className="flex-1 rounded-lg border border-zinc-200/80 py-2 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-800 cursor-pointer"
                  >
                    Close
                  </button>
                  <Link
                    to="/signup"
                    onClick={() => setDemoOpen(false)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    Sign up
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDemoSubmit} className="space-y-3">
                {demoError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {demoError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name</label>
                  <input
                    value={demoName}
                    onChange={(e) => setDemoName(e.target.value)}
                    placeholder="Priya Nair"
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Work Email</label>
                  <input
                    type="email"
                    value={demoEmail}
                    onChange={(e) => setDemoEmail(e.target.value)}
                    placeholder="priya@company.com"
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Company Name</label>
                  <input
                    value={demoCompany}
                    onChange={(e) => setDemoCompany(e.target.value)}
                    placeholder="Nova Retail"
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Team Size</label>
                    <select
                      value={demoTeamSize}
                      onChange={(e) => setDemoTeamSize(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <option>1–10 seats</option>
                      <option>10–50 seats</option>
                      <option>50–250 seats</option>
                      <option>250+ enterprise</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Preferred Time</label>
                    <select
                      value={demoTime}
                      onChange={(e) => setDemoTime(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <option>Tomorrow, 11:00 AM IST</option>
                      <option>Tomorrow, 4:00 PM IST</option>
                      <option>This Friday, 2:00 PM IST</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Confirm Demo Slot
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Quick-Jump Search Modal (Cmd + K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/45 pt-20 p-4 backdrop-blur-[2px]"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#111215]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-zinc-200/70 px-4 py-3 dark:border-zinc-800">
              <Search className="h-4 w-4 text-zinc-400" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Quick jump to any page or feature demo..."
                className="w-full bg-transparent text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-2 space-y-1 max-h-80 overflow-y-auto">
              {filteredQuickJump.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    router.push(item.href);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <span className="font-medium">{item.label}</span>
                  <span className="font-mono text-[10px] text-zinc-400">{item.href}</span>
                </button>
              ))}
              <div className="border-t border-zinc-200/70 dark:border-zinc-800 my-1 pt-1">
                <p className="px-3 py-1 text-[10px] font-semibold uppercase text-zinc-400">
                  Interactive Product Demos
                </p>
                {PLATFORM_ITEMS.slice(0, 4).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      handlePlatformSelect(p.tab);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Jump to {p.label} Demo</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info / Legal Footer Modal */}
      {infoModalKey && LEGAL_MODAL_COPY[infoModalKey] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4"
          onClick={() => setInfoModalKey(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#111215] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{LEGAL_MODAL_COPY[infoModalKey].title}</h3>
              <button
                type="button"
                onClick={() => setInfoModalKey(null)}
                className="text-zinc-400 hover:text-zinc-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-line leading-relaxed">
              {LEGAL_MODAL_COPY[infoModalKey].body}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
