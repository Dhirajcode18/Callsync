"use client";

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Zap,
} from "lucide-react";
import { MarketingShell, type HeroStageTab } from "@/components/marketing/MarketingShell";

const STAGE_TABS: Array<{ id: HeroStageTab; label: string }> = [
  { id: "pipeline", label: "Pipeline & 360°" },
  { id: "softphone", label: "Softphone & AI" },
  { id: "inbox", label: "WhatsApp Inbox" },
  { id: "workflows", label: "Workflows" },
];

const INITIAL_STAGE_LEADS = [
  { id: "l1", name: "Aarav Sharma", company: "Apex FinTech", stage: "Demo", value: "₹1,20,000", owner: "Meera K." },
  { id: "l2", name: "Priya Nair", company: "Nova Retail", stage: "Qualified", value: "₹85,000", owner: "Rohan D." },
  { id: "l3", name: "Vikram Patel", company: "Zenith Logistics", stage: "New", value: "₹2,40,000", owner: "Arjun K." },
  { id: "l4", name: "Sneha Iyer", company: "Pulse EdTech", stage: "Won", value: "₹1,65,000", owner: "Sana S." },
];

const ROLE_PROOF = {
  "Sales Teams": {
    metric1: { label: "Speed-to-Lead", value: "8.4s" },
    metric2: { label: "Connect Rate", value: "64.2%" },
    metric3: { label: "Pipeline Lift", value: "+38%" },
    quote: "Moving from 5 disconnected tools to CallSync doubled our outbound demo conversion in 3 weeks.",
    author: "Rohan Mehta, VP Sales at CloudScale India",
  },
  "Support & CX": {
    metric1: { label: "First Response", value: "42s" },
    metric2: { label: "SLA Adherence", value: "99.1%" },
    metric3: { label: "CSAT Score", value: "4.9/5" },
    quote: "Every WhatsApp thread, call recording, and ticket sits on one Customer 360° timeline.",
    author: "Ananya Verma, Head of CX at Vanguard Health",
  },
  "Founders & Ops": {
    metric1: { label: "Tools Replaced", value: "6 -> 1" },
    metric2: { label: "Monthly Savings", value: "₹1.8L" },
    metric3: { label: "Setup Time", value: "15m" },
    quote: "Strict PostgreSQL org isolation plus instant Meta & Twilio webhooks saved months of dev time.",
    author: "Kabir Malhotra, COO at Orion Manufacturing",
  },
  Agencies: {
    metric1: { label: "Client Workspaces", value: "24" },
    metric2: { label: "Ad ROAS Tracked", value: "4.6x" },
    metric3: { label: "Auto-Routed Leads", value: "18,400" },
    quote: "Landing pages, Meta Lead Ads, and instant WhatsApp callbacks run on autopilot for every client.",
    author: "Ishita Joshi, Founder at Solstice Growth",
  },
} as const;

export default function LandingPage() {
  const [stageTab, setStageTab] = useState<HeroStageTab>("pipeline");
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  // Interactive Pipeline state
  const [leads, setLeads] = useState(INITIAL_STAGE_LEADS);
  const [selectedLeadId, setSelectedLeadId] = useState("l1");

  // Interactive Softphone state
  const [callActive, setCallActive] = useState(false);
  const [callSec, setCallSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [held, setHeld] = useState(false);
  const [dialInput, setDialInput] = useState("+91 98200 10001");

  // Interactive WhatsApp state
  const [chatThread, setChatThread] = useState([
    { id: "c1", from: "customer", text: "Hi! Can we enable WhatsApp + WebRTC calling for 35 reps?" },
    { id: "c2", from: "agent", text: "Yes! CallSync provisions all 35 seats and DID routing in 5 mins." },
  ]);
  const [chatInput, setChatInput] = useState("");

  // Interactive Workflows state
  const [wfRules, setWfRules] = useState([
    { id: "w1", name: "Missed Call -> Instant WhatsApp + Callback Task", active: true },
    { id: "w2", name: "Meta Lead -> Round-Robin Assign & Welcome Email", active: true },
  ]);
  const [wfLogs, setWfLogs] = useState<string[]>([
    "Ready — click 'Run Test Trigger' to simulate live execution.",
  ]);

  // Proof Role Filter + Bento interactive states
  const [proofRole, setProofRole] = useState<keyof typeof ROLE_PROOF>("Sales Teams");
  const [annualPreview, setAnnualPreview] = useState(true);
  const [bentoFilter, setBentoFilter] = useState<"All" | "Hot" | "Demo">("All");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("stage");
    if (q === "pipeline" || q === "softphone" || q === "inbox" || q === "workflows") {
      const raf = requestAnimationFrame(() => setStageTab(q));
      return () => cancelAnimationFrame(raf);
    }
  }, []);

  useEffect(() => {
    if (!callActive) return;
    const t = setInterval(() => setCallSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [callActive]);

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || leads[0];
  const activeProof = ROLE_PROOF[proofRole];

  const moveStage = (id: string, nextStage: string) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage: nextStage } : l)));
  };

  const runTestWorkflow = () => {
    const activeCount = wfRules.filter((r) => r.active).length;
    setWfLogs([
      `[00ms] Triggered lead_created event`,
      `[14ms] Evaluated ${activeCount} active workflow rule(s)`,
      `[38ms] Dispatched WhatsApp template & created follow-up task`,
    ]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <MarketingShell
        onSelectStageTab={setStageTab}
        demoModalExternalOpen={demoModalOpen}
        setDemoModalExternalOpen={setDemoModalOpen}
      >
        {/* 1. HERO SECTION */}
        <section className="mx-auto max-w-6xl px-5 pt-16 pb-14 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-6"
          >
            <button
              type="button"
              onClick={() => {
                setStageTab("workflows");
                document.getElementById("product-stage")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white px-3.5 py-1 text-xs font-medium text-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-indigo-300 dark:border-zinc-800 dark:bg-[#111215] dark:text-zinc-300 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>New: AI Voice &amp; Workflow Engine</span>
              <ArrowRight className="h-3 w-3 text-zinc-400" />
            </button>

            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-zinc-950 sm:text-6xl dark:text-white">
              The operating system for modern business.
            </h1>

            <p className="mx-auto max-w-2xl text-sm text-zinc-600 leading-relaxed sm:text-base dark:text-zinc-400">
              Unify your CRM pipeline, browser WebRTC calling, WhatsApp &amp; omnichannel inbox,
              campaigns, support tickets, and automated workflows in one architectural workspace.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 shadow-xs"
              >
                Sign up
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200/80 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111215] dark:text-zinc-200 cursor-pointer"
              >
                Book a demo
              </button>
              <Link
                to="/login"
                className="px-3 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              >
                Sign in →
              </Link>
            </div>
          </motion.div>

          {/* INTERACTIVE HERO PRODUCT STAGE */}
          <motion.div
            id="product-stage"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="mt-12 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white text-left shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:border-zinc-800 dark:bg-[#111215]"
          >
            {/* Stage Window Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="ml-2 font-mono text-[11px] text-zinc-400">
                  CallSync / Workspace
                </span>
              </div>

              <div className="flex flex-wrap gap-1 rounded-lg border border-zinc-200/80 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                {STAGE_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStageTab(t.id)}
                    className={`relative rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                      stageTab === t.id
                        ? "text-white"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"
                    }`}
                  >
                    {stageTab === t.id && (
                      <motion.span
                        layoutId="hero-stage-pill"
                        className="absolute inset-0 rounded-md bg-indigo-600"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Stage Content */}
            <div className="p-5 min-h-[340px]">
              {stageTab === "pipeline" && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="lg:col-span-8 space-y-2">
                    <div className="flex items-center justify-between text-xs text-zinc-500 pb-1">
                      <span className="font-mono text-[11px] uppercase">[ 01 / LIVE PIPELINE ]</span>
                      <span>Click a row or switch stages</span>
                    </div>
                    <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200/80 dark:divide-zinc-800 dark:border-zinc-800">
                      {leads.map((l) => (
                        <div
                          key={l.id}
                          onClick={() => setSelectedLeadId(l.id)}
                          className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs cursor-pointer ${
                            selectedLeadId === l.id
                              ? "bg-indigo-50/60 dark:bg-indigo-950/30"
                              : "hover:bg-zinc-50 dark:hover:bg-zinc-900"
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">{l.name}</p>
                            <p className="text-[11px] text-zinc-500">{l.company} • {l.owner}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono tabular-nums font-semibold">{l.value}</span>
                            <select
                              value={l.stage}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => moveStage(l.id, e.target.value)}
                              className="rounded-md border border-zinc-200/80 bg-white px-2 py-1 text-[11px] font-medium dark:border-zinc-700 dark:bg-zinc-900"
                            >
                              <option>New</option>
                              <option>Qualified</option>
                              <option>Demo</option>
                              <option>Won</option>
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Customer 360 Detail Panel */}
                  <div className="lg:col-span-4 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                    <p className="font-mono text-[10px] uppercase text-indigo-600">Customer 360°</p>
                    <div>
                      <h4 className="text-sm font-semibold">{selectedLead.name}</h4>
                      <p className="text-xs text-zinc-500">{selectedLead.company}</p>
                    </div>
                    <div className="space-y-1.5 text-xs border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Stage</span>
                        <span className="font-semibold text-indigo-600">{selectedLead.stage}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Value</span>
                        <span className="font-mono tabular-nums font-semibold">{selectedLead.value}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Owner</span>
                        <span>{selectedLead.owner}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStageTab("softphone");
                        setCallActive(true);
                        setCallSec(0);
                      }}
                      className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Call {selectedLead.name} in Softphone
                    </button>
                  </div>
                </div>
              )}

              {stageTab === "softphone" && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 items-center">
                  <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">WebRTC Browser Softphone</span>
                      <span className="font-mono text-xs tabular-nums text-emerald-600">
                        {callActive ? `LIVE 00:${String(callSec).padStart(2, "0")}` : "READY"}
                      </span>
                    </div>
                    <input
                      value={dialInput}
                      onChange={(e) => setDialInput(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200/80 bg-white px-3 py-2 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDialInput((v) => v + d)}
                          className="rounded-lg border border-zinc-200/80 bg-white py-1.5 font-mono text-xs font-semibold hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 cursor-pointer"
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      {!callActive ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCallSec(0);
                            setCallActive(true);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <Phone className="h-3.5 w-3.5" /> Start Call
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setMuted(!muted)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-200/80 bg-white py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950 cursor-pointer"
                          >
                            {muted ? <MicOff className="h-3.5 w-3.5 text-rose-500" /> : <Mic className="h-3.5 w-3.5" />}
                            {muted ? "Muted" : "Mute"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHeld(!held)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-200/80 bg-white py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950 cursor-pointer"
                          >
                            {held ? <Play className="h-3.5 w-3.5 text-amber-500" /> : <Pause className="h-3.5 w-3.5" />}
                            {held ? "Held" : "Hold"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCallActive(false)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-rose-600 py-2 text-xs font-medium text-white cursor-pointer"
                          >
                            <PhoneOff className="h-3.5 w-3.5" /> End
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Sparkles className="h-3 w-3" /> Gemini AI Summary • Sentiment: Positive
                    </span>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed rounded-xl border border-zinc-200/80 p-4 dark:border-zinc-800">
                      &ldquo;Prospect confirmed 45-seat sales floor requirement, requested WhatsApp
                      Cloud API automation + predictive dialing demo for Thursday.&rdquo;
                    </p>
                  </div>
                </div>
              )}

              {stageTab === "inbox" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-mono text-[11px] uppercase">[ 03 / WHATSAPP CLOUD INBOX ]</span>
                    <span className="text-emerald-600 font-medium">Live Thread</span>
                  </div>
                  <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-4 max-h-52 overflow-y-auto dark:border-zinc-800 dark:bg-zinc-900/50">
                    {chatThread.map((m) => (
                      <div key={m.id} className={`flex ${m.from === "agent" ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`rounded-xl px-3.5 py-2 text-xs max-w-[75%] ${
                            m.from === "agent"
                              ? "bg-indigo-600 text-white"
                              : "bg-white border border-zinc-200/80 text-zinc-800 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-200"
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!chatInput.trim()) return;
                      setChatThread((p) => [...p, { id: String(Date.now()), from: "agent", text: chatInput.trim() }]);
                      setChatInput("");
                    }}
                    className="flex gap-2"
                  >
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Send a test WhatsApp reply..."
                      className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" /> Reply
                    </button>
                  </form>
                </div>
              )}

              {stageTab === "workflows" && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2.5">
                    {wfRules.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-xl border border-zinc-200/80 p-3.5 text-xs dark:border-zinc-800"
                      >
                        <span className="font-medium">{r.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setWfRules((prev) =>
                              prev.map((item) => (item.id === r.id ? { ...item, active: !item.active } : item))
                            )
                          }
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                            r.active
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
                          }`}
                        >
                          {r.active ? "ON" : "OFF"}
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={runTestWorkflow}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      <Zap className="h-3.5 w-3.5" /> Run Test Trigger
                    </button>
                  </div>
                  <div className="rounded-xl border border-zinc-200/80 bg-[#0B0C0E] p-4 font-mono text-[11px] text-emerald-400 space-y-1.5 dark:border-zinc-800">
                    <p className="text-zinc-500">{"// Workflow Execution Trace"}</p>
                    {wfLogs.map((log, i) => (
                      <p key={i}>{log}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </section>

        {/* 2. CUSTOMER PROOF & METRICS STRIP */}
        <section className="border-y border-zinc-200/80 bg-white py-14 dark:border-zinc-800 dark:bg-[#111215]">
          <div className="mx-auto max-w-6xl px-5 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6 text-xs font-semibold uppercase tracking-widest text-zinc-400">
                <span>Apex FinTech</span>
                <span>Nova Retail</span>
                <span>CloudScale</span>
                <span>Vanguard Health</span>
                <span>Pulse EdTech</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(ROLE_PROOF) as Array<keyof typeof ROLE_PROOF>).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setProofRole(role)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                      proofRole === role
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-zinc-200/80 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              {[activeProof.metric1, activeProof.metric2, activeProof.metric3].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-zinc-200/80 bg-[#FAFAFA] p-5 dark:border-zinc-800 dark:bg-[#0B0C0E]"
                >
                  <p className="text-xs text-zinc-500">{m.label}</p>
                  <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-zinc-950 dark:text-white">
                    {m.value}
                  </p>
                </div>
              ))}
              <div className="rounded-xl border border-zinc-200/80 bg-[#FAFAFA] p-5 flex flex-col justify-between dark:border-zinc-800 dark:bg-[#0B0C0E]">
                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  &ldquo;{activeProof.quote}&rdquo;
                </p>
                <p className="mt-3 text-[11px] font-medium text-zinc-500">{activeProof.author}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE FEATURE BENTO GRID */}
        <section className="mx-auto max-w-6xl px-5 py-16 space-y-6">
          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase text-indigo-600">[ 02 / PLATFORM BENTO ]</span>
            <h2 className="text-2xl font-bold tracking-tight">Everything required to run revenue ops.</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-[#111215]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Real-Time CRM &amp; Custom Pipelines</h3>
                <div className="flex gap-1">
                  {(["All", "Hot", "Demo"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setBentoFilter(f)}
                      className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                        bentoFilter === f ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-zinc-500">
                Showing {bentoFilter === "All" ? "all 25 pipeline records" : `filtered "${bentoFilter}" opportunities`} with drag-and-drop Kanban &amp; bulk Data Table.
              </p>
              <Link to="/signup" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                Sign up <ArrowRight className="h-3 w-3" />
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-[#111215]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Browser Calling &amp; Call Intelligence</h3>
                <span className="font-mono text-[11px] text-emerald-600">Twilio + Gemini</span>
              </div>
              <p className="text-xs text-zinc-500">
                Persistent WebRTC softphone dock, Listen/Whisper/Barge monitoring, Deepgram transcription, and instant sentiment scoring.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStageTab("softphone");
                  document.getElementById("product-stage")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Open Live Softphone Preview <ArrowRight className="h-3 w-3" />
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-[#111215]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Omnichannel Inbox &amp; Campaigns</h3>
                <MessageSquare className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="text-xs text-zinc-500">
                Shared Meta WhatsApp Business API inbox, DLT SMS &amp; Resend email templates, predictive dialers, and landing pages.
              </p>
              <Link to="/customers" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                See Customer Stories <ArrowRight className="h-3 w-3" />
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-[#111215]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">No-Code Automation Rules</h3>
                <Workflow className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="text-xs text-zinc-500">
                Trigger automated WhatsApp follow-ups, task creation, ticket escalation, and round-robin assignment on every call, lead, or chat.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStageTab("workflows");
                  document.getElementById("product-stage")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Test Workflow Engine <ArrowRight className="h-3 w-3" />
              </button>
            </motion.div>
          </div>
        </section>

        {/* 4. SECURITY & ARCHITECTURE STRIP */}
        <section className="border-y border-zinc-200/80 bg-white py-14 dark:border-zinc-800 dark:bg-[#111215]">
          <div className="mx-auto max-w-6xl px-5 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase text-indigo-600">[ 03 / SECURITY ]</span>
                <h2 className="text-2xl font-bold tracking-tight mt-1">Enterprise multi-tenancy by default.</h2>
              </div>
              <Link
                to="/security"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-800"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Explore Security Architecture
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Lock, title: "Multi-Tenant Isolation", desc: "Every PostgreSQL table enforces org_id Row-Level Security (RLS)." },
                { icon: Users, title: "Role-Based Access", desc: "Strict super_admin, manager, and agent route & API boundaries." },
                { icon: ShieldCheck, title: "Webhook Security", desc: "Verified Meta & Twilio signatures plus optional x-webhook-secret." },
                { icon: CheckCircle2, title: "Full Auditability", desc: "CSV import logs, call recordings, and workflow trace logs." },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.title}
                    className="rounded-xl border border-zinc-200/80 bg-[#FAFAFA] p-4 space-y-2 dark:border-zinc-800 dark:bg-[#0B0C0E]"
                  >
                    <Icon className="h-4 w-4 text-indigo-600" />
                    <h3 className="text-xs font-semibold">{s.title}</h3>
                    <p className="text-xs text-zinc-500 leading-relaxed">{s.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. PRICING PREVIEW & FINAL CTA */}
        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 md:p-12 text-center space-y-6 dark:border-zinc-800 dark:bg-[#111215]">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-zinc-50 p-1 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setAnnualPreview(false)}
                className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                  !annualPreview ? "bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-white" : "text-zinc-500"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualPreview(true)}
                className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                  annualPreview ? "bg-indigo-600 text-white" : "text-zinc-500"
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>

            <h2 className="text-3xl font-bold tracking-tight">
              Start at{" "}
              <span className="font-mono tabular-nums text-indigo-600">
                {annualPreview ? "₹1,499" : "₹1,899"}
              </span>
              /seat/month
            </h2>
            <p className="mx-auto max-w-xl text-xs text-zinc-500">
              Includes unified CRM, WebRTC softphone, WhatsApp inbox, and automation workflows. Compare all 4 plans on our Pricing page.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Sign up <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="rounded-lg border border-zinc-200/80 px-5 py-2.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 cursor-pointer"
              >
                Book a demo
              </button>
              <Link to="/pricing" className="text-sm font-medium text-indigo-600 hover:underline px-2">
                View full pricing →
              </Link>
            </div>
          </div>
        </section>
      </MarketingShell>
    </MotionConfig>
  );
}
