"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ManagerDashboard from "./ManagerDashboard";
import { usePathname, useRouter, useSearchParams } from "@/frontend/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Ear,
  Headphones,
  IndianRupee,
  ListChecks,
  LogOut,
  Mic,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Plus,
  Radio,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  signOutClientSession,
  useClientSession,
} from "@/lib/auth/client-session";
import { useRevOSStore } from "@/store/revos-store";
import {
  AgentStatusPill,
  Badge,
  Button,
  Card,
  CardHeader,
  KpiCard,
  Modal,
} from "@/components/ui/primitives";
import { formatCurrency, formatDuration, formatRelativeTime } from "@/lib/utils";

type DashboardTab = "overview" | "calls" | "sales" | "channels";

const HOURLY_TRAFFIC = [
  { hour: "09:00", calls: 34, connected: 27 },
  { hour: "10:00", calls: 52, connected: 43 },
  { hour: "11:00", calls: 68, connected: 58 },
  { hour: "12:00", calls: 44, connected: 35 },
  { hour: "14:00", calls: 71, connected: 61 },
  { hour: "15:00", calls: 79, connected: 69 },
];

const CHANNEL_ANALYTICS = {
  whatsapp: {
    title: "WhatsApp Cloud API & WATI Analytics",
    kpis: [
      { label: "Sent Messages", value: "4,820", sub: "98.6% delivery" },
      { label: "Delivered", value: "4,752", sub: "Graph API v27" },
      { label: "Read Rate", value: "84.2%", sub: "Avg read 4m" },
      { label: "Replies / Leads", value: "1,140", sub: "23.6% reply rate" },
    ],
    chart: [
      { day: "Mon", sent: 620, engaged: 510 },
      { day: "Tue", sent: 790, engaged: 680 },
      { day: "Wed", sent: 840, engaged: 712 },
      { day: "Thu", sent: 910, engaged: 795 },
      { day: "Fri", sent: 1020, engaged: 874 },
      { day: "Sat", sent: 640, engaged: 530 },
    ],
  },
  email: {
    title: "Email SMTP & Resend Deliverability",
    kpis: [
      { label: "Emails Sent", value: "12,400", sub: "Verified DKIM/SPF" },
      { label: "Open Rate", value: "46.8%", sub: "+6.2% vs last wk" },
      { label: "Click Rate", value: "11.4%", sub: "1,413 link clicks" },
      { label: "Bounce Rate", value: "0.7%", sub: "Auto-suppressed" },
    ],
    chart: [
      { day: "Mon", sent: 1800, engaged: 810 },
      { day: "Tue", sent: 2100, engaged: 990 },
      { day: "Wed", sent: 2450, engaged: 1180 },
      { day: "Thu", sent: 1950, engaged: 920 },
      { day: "Fri", sent: 2600, engaged: 1290 },
      { day: "Sat", sent: 1500, engaged: 630 },
    ],
  },
  sms: {
    title: "DLT-Verified SMS Gateway Analytics",
    kpis: [
      { label: "SMS Sent", value: "8,950", sub: "MSG91 / Twilio" },
      { label: "Delivered", value: "8,681", sub: "97.0% DLT pass" },
      { label: "Link Clicks", value: "942", sub: "10.8% CTR" },
      { label: "Failed / DND", value: "269", sub: "Suppressed" },
    ],
    chart: [
      { day: "Mon", sent: 1200, engaged: 132 },
      { day: "Tue", sent: 1450, engaged: 164 },
      { day: "Wed", sent: 1600, engaged: 178 },
      { day: "Thu", sent: 1500, engaged: 169 },
      { day: "Fri", sent: 1900, engaged: 198 },
      { day: "Sat", sent: 1300, engaged: 101 },
    ],
  },
  ads: {
    title: "Paid Ads Manager (Meta & Google)",
    kpis: [
      { label: "Ad Spend", value: "₹64,200", sub: "Budget ₹1,50,000" },
      { label: "Impressions", value: "142,000", sub: "CPM ₹452" },
      { label: "Clicks", value: "4,890", sub: "3.44% CTR" },
      { label: "Conversions", value: "192", sub: "CPL ₹334" },
    ],
    chart: [
      { day: "Mon", sent: 21000, engaged: 720 },
      { day: "Tue", sent: 24500, engaged: 840 },
      { day: "Wed", sent: 26000, engaged: 910 },
      { day: "Thu", sent: 23000, engaged: 790 },
      { day: "Fri", sent: 28500, engaged: 990 },
      { day: "Sat", sent: 19000, engaged: 640 },
    ],
  },
};

function DashboardInner() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("tab") as DashboardTab | null;

  const {
    organization,
    backendMode,
    agents,
    currentAgentId,
    tasks,
    calls,
    leads,
    leadStages,
    contacts,
    userGroups,
    campaigns,
    softphone,
    onboardingProgress,
    toggleTaskStatus,
    addTask,
    setMonitorMode,
    openCustomer360,
    addContact,
    addLead,
    hydrateOnboardingProgress,
    dismissOnboardingBanner,
    showToast,
  } = useRevOSStore();

  useEffect(() => {
    hydrateOnboardingProgress();
  }, [hydrateOnboardingProgress]);

  const session = useClientSession();
  const [selectedTab, setTab] = useState<DashboardTab>(
    initialParam && ["overview", "calls", "sales", "channels"].includes(initialParam)
      ? initialParam
      : "overview"
  );
  const [callSubTab, setCallSubTab] = useState<"live" | "queue">("live");
  const [channelSubTab, setChannelSubTab] = useState<keyof typeof CHANNEL_ANALYTICS>("whatsapp");
  const [timeRange, setTimeRange] = useState<"today" | "week" | "month" | "all">("week");

  const [taskTitle, setTaskTitle] = useState("");
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadValue, setLeadValue] = useState("75000");

  const currentAgent = agents.find((a) => a.id === currentAgentId) || agents[0];
  const effectiveRole = session?.role || currentAgent.role;
  const isAgentOnly = pathname === "/dashboard/agent" || effectiveRole === "agent";
  const tab = isAgentOnly ? "overview" : selectedTab;
  const dashboardUserId = session?.userId || currentAgent.id;

  const visibleTasks = useMemo(
    () => (isAgentOnly ? tasks.filter((t) => t.assigned_to === dashboardUserId) : tasks),
    [tasks, isAgentOnly, dashboardUserId]
  );

  const phoneMetrics = useMemo(() => {
    const total = calls.length;
    const incoming = calls.filter((c) => c.direction === "inbound").length;
    const outgoing = calls.filter((c) => c.direction === "outbound").length;
    const predictive = calls.filter((c) => c.direction === "predictive").length;
    const progressive = calls.filter((c) => c.direction === "progressive").length;
    const obd = calls.filter((c) => c.direction === "obd").length;
    const missed = calls.filter((c) => c.status === "missed").length;
    const connected = calls.filter((c) => c.status === "completed" || c.status === "in-progress").length;
    const uniqueContacts = new Set(calls.map((c) => c.contact_id).filter(Boolean));
    const newCallers = Math.max(1, Math.round(uniqueContacts.size * 0.65));
    const oldCallers = Math.max(0, uniqueContacts.size - newCallers);
    return { total, incoming, outgoing, predictive, progressive, obd, missed, connected, newCallers, oldCallers };
  }, [calls]);

  const funnelData = useMemo(
    () =>
      leadStages
        .slice()
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((st) => {
          const stLeads = leads.filter((l) => l.stage_id === st.id);
          return {
            name: st.name,
            count: stLeads.length,
            value: stLeads.reduce((s, l) => s + l.deal_value, 0),
            color: st.color,
            conversionPct: leads.length ? Math.round((stLeads.length / leads.length) * 100) : 0,
          };
        }),
    [leadStages, leads]
  );

  const sourceData = useMemo(() => {
    const counts: Record<string, { source: string; leads: number; value: number }> = {};
    for (const l of leads) {
      const key = l.source.replace("_", " ");
      if (!counts[key]) counts[key] = { source: key, leads: 0, value: 0 };
      counts[key].leads += 1;
      counts[key].value += l.deal_value;
    }
    return Object.values(counts);
  }, [leads]);

  const agentDistribution = useMemo(
    () =>
      agents
        .filter((a) => !a.deleted_at)
        .map((a) => {
          const owned = leads.filter((l) => l.assigned_to === a.id);
          return {
            agent: a,
            count: owned.length,
            value: owned.reduce((s, l) => s + l.deal_value, 0),
            won: owned.filter((l) => l.status === "won").length,
          };
        }),
    [agents, leads]
  );

  const pipelineValue = useMemo(
    () => leads.reduce((sum, l) => sum + l.deal_value, 0),
    [leads]
  );

  const closedWonValue = useMemo(() => {
    const wonIds = new Set(leadStages.filter((s) => s.is_closed_won).map((s) => s.id));
    return leads
      .filter((l) => wonIds.has(l.stage_id) || l.status === "won")
      .reduce((sum, l) => sum + l.deal_value, 0);
  }, [leads, leadStages]);

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim()) return;
    const contact = addContact({
      segment_id: null,
      owner_id: dashboardUserId,
      full_name: leadName.trim(),
      phone: leadPhone.trim(),
      email: null,
      company: leadCompany.trim() || null,
      is_customer: false,
      tags: ["dashboard-quick-add"],
      custom_fields: {},
    });
    addLead({
      contact_id: contact.id,
      stage_id: leadStages[0]?.id || "",
      assigned_to: dashboardUserId,
      source: "manual",
      deal_value: Number(leadValue) || 0,
      status: "open",
    });
    setLeadName("");
    setLeadPhone("");
    setLeadCompany("");
    setAddLeadOpen(false);
    showToast(`Added ${contact.full_name} to pipeline!`);
  };

  const handleSignOut = async () => {
    await signOutClientSession();
    router.push("/login");
  };

  const showOnboardingBanner = backendMode === "demo" &&
    onboardingProgress.skippedSteps.length > 0 && !onboardingProgress.bannerDismissed;
  const firstSkippedStep = onboardingProgress.skippedSteps[0] || 2;
  const currentChannelStats = CHANNEL_ANALYTICS[channelSubTab];

  return (
    <div className="space-y-6">
      {effectiveRole === "super_admin" && organization.settings?.onboarding_pending === true && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100">
          <p>Finish setting up your pipeline, team, and channels.</p>
          <Link to="/onboarding" className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 font-medium text-white hover:bg-indigo-700">
            Finish workspace setup <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
      {/* Resumable 5-Step Onboarding Banner */}
      {showOnboardingBanner && !isAgentOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 text-xs text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100">
          <div className="flex items-center gap-2.5">
            <Badge tone="indigo">Setup Incomplete</Badge>
            <span>
              You skipped {onboardingProgress.skippedSteps.length} onboarding step(s) (Step{" "}
              {onboardingProgress.skippedSteps.join(", ")}). Finish configuring your CallSync workspace anytime.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/onboarding?step=${firstSkippedStep}`}>
              <Button size="sm">
                Resume Setup
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <button
              onClick={dismissOnboardingBanner}
              aria-label="Dismiss onboarding reminder"
              className="rounded p-1 text-indigo-600 hover:bg-indigo-100 dark:text-indigo-300 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Authenticated Welcome Header */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#111215]">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              {isAgentOnly ? "Agent dashboard" : "Admin dashboard"}
            </h1>
            <Badge tone="indigo">{effectiveRole.replace("_", " ")}</Badge>
            <Badge tone="emerald">{session?.companyName || organization.name}</Badge>
          </div>
          <p className="text-xs text-zinc-500">
            Signed in as <span className="font-mono">{session?.email || currentAgent.email}</span> •{" "}
            {isAgentOnly
              ? "Focused execution queue & floating softphone"
              : "Unified Command Center across Tasks, Live Calls, Sales & Channels"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <Button size="sm" onClick={() => setAddLeadOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Lead
          </Button>
          <Button size="sm" variant="outline" onClick={handleSignOut}>
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </Card>

      {/* Consolidated 4-Tab Bar */}
      {effectiveRole !== "manager" && <Link to="/agents/voice" className="group flex items-center gap-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900 dark:bg-indigo-950/40">
        <span className="rounded-xl bg-indigo-600 p-3 text-white"><Mic size={22}/></span>
        <div className="flex-1">
          <h2 className="font-semibold">Agent Studio · Create and test voice agents</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">Choose a role, add your business details and try a conversation in your browser.</p>
        </div>
        <ArrowRight className="text-indigo-500 transition-transform group-hover:translate-x-1"/>
      </Link>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
          <button
            onClick={() => setTab("overview")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === "overview"
                ? "bg-indigo-600 text-white"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Overview
          </button>
          {!isAgentOnly && (
            <>
              <button
                onClick={() => setTab("calls")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "calls"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                Calls &amp; Queue
              </button>
              <button
                onClick={() => setTab("sales")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "sales"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                Sales
              </button>
              <button
                onClick={() => setTab("channels")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "channels"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Channels &amp; Ads
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { label: "Leads", href: "/crm/leads" },
            { label: "Inbox", href: "/engage/inbox" },
            { label: "Catalog", href: "/catalog" },
            ...(isAgentOnly ? [] : [
              { label: "Phone numbers", href: "/admin/phone-numbers" },
              { label: "Campaigns", href: "/campaigns" },
              { label: "Channels", href: "/channels" },
            ]),
          ].map((ql) => (
            <Link
              key={ql.href}
              to={ql.href}
              className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {ql.label} →
            </Link>
          ))}
        </div>
      </div>

      {/* TAB 1: OVERVIEW (One Task List + One Live Team Status Table) */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Open Tasks"
              value={visibleTasks.filter((t) => t.status === "open").length}
              icon={<Clock className="h-5 w-5" />}
              tone="indigo"
            />
            <KpiCard
              label="Completed Tasks"
              value={visibleTasks.filter((t) => t.status === "completed").length}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="emerald"
            />
            <KpiCard
              label="Overdue Tasks"
              value={visibleTasks.filter((t) => t.status === "overdue").length}
              icon={<ListChecks className="h-5 w-5" />}
              tone="rose"
            />
            <KpiCard
              label={isAgentOnly ? "My tasks / deals" : "All Tasks / Deals"}
              value={`${visibleTasks.length} / ${isAgentOnly ? leads.filter(lead => lead.assigned_to === dashboardUserId).length : leads.length}`}
              icon={<Activity className="h-5 w-5" />}
              tone="sky"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Single Task List */}
            <Card className={isAgentOnly ? "xl:col-span-12 overflow-hidden" : "xl:col-span-7 overflow-hidden"}>
              <CardHeader
                title={isAgentOnly ? "My task queue" : "Team Task Queue"}
                subtitle={isAgentOnly ? "Follow-ups and callbacks assigned to you" : "Follow-ups and callbacks across your workspace"}
                action={
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!taskTitle.trim()) return;
                      addTask({
                        title: taskTitle.trim(),
                        task_type: "follow_up",
                        assigned_to: dashboardUserId,
                        contact_id: contacts[0]?.id || null,
                        due_at: new Date(Date.now() + 86400000).toISOString(),
                        status: "open",
                      });
                      setTaskTitle("");
                      showToast("Task added");
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="Quick add task..."
                      className="rounded-lg border border-zinc-200/80 px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                    />
                    <Button size="sm" type="submit">
                      Add
                    </Button>
                  </form>
                }
              />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                    <tr>
                      <th className="px-4 py-2.5">Done</th>
                      <th className="px-4 py-2.5">Task</th>
                      <th className="px-4 py-2.5">Contact</th>
                      <th className="px-4 py-2.5">Due</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {visibleTasks.map((t) => {
                      const c = contacts.find((ct) => ct.id === t.contact_id);
                      return (
                        <tr key={t.id}>
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={t.status === "completed"}
                              onChange={() => toggleTaskStatus(t.id)}
                              className="cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-3 font-medium">{t.title}</td>
                          <td className="px-4 py-3">
                            {c ? (
                              <button
                                onClick={() => openCustomer360(c.id)}
                                className="text-indigo-600 hover:underline font-medium cursor-pointer"
                              >
                                {c.full_name}
                              </button>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-zinc-500">
                            {formatRelativeTime(t.due_at)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              tone={
                                t.status === "completed"
                                  ? "emerald"
                                  : t.status === "overdue"
                                    ? "rose"
                                    : "indigo"
                              }
                            >
                              {t.status}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Single Live Team Status Table */}
            {!isAgentOnly && <Card className="xl:col-span-5 overflow-hidden">
              <CardHeader
                title="Live Team Status"
                subtitle="Real-time seat presence, role & login timestamp"
              />
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Team Member</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Login</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {agents.filter((a) => !a.deleted_at).map((a, idx) => (
                    <tr key={a.id}>
                      <td className="px-3 py-3 font-mono text-zinc-400">{idx + 1}</td>
                      <td className="px-3 py-3">
                        <p className="font-medium">{a.full_name}</p>
                        <p className="text-[10px] capitalize text-zinc-400">
                          {a.role.replace("_", " ")}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <AgentStatusPill status={a.status} breakReason={a.break_reason} />
                      </td>
                      <td className="px-3 py-3 font-mono text-zinc-500">
                        {formatRelativeTime(a.last_login_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>}
          </div>
        </div>
      )}

      {/* TAB 2: CALLS & QUEUE */}
      {tab === "calls" && !isAgentOnly && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <KpiCard label="Total Calls" value={phoneMetrics.total} icon={<PhoneCall className="h-4 w-4" />} tone="indigo" />
            <KpiCard label="Incoming" value={phoneMetrics.incoming} icon={<PhoneIncoming className="h-4 w-4" />} tone="emerald" />
            <KpiCard label="Outgoing" value={phoneMetrics.outgoing} icon={<PhoneOutgoing className="h-4 w-4" />} tone="sky" />
            <KpiCard label="Predictive" value={phoneMetrics.predictive} icon={<Radio className="h-4 w-4" />} tone="indigo" />
            <KpiCard label="Progressive" value={phoneMetrics.progressive} icon={<PhoneForwarded className="h-4 w-4" />} tone="sky" />
            <KpiCard label="OBD Broadcast" value={phoneMetrics.obd} icon={<Mic className="h-4 w-4" />} tone="amber" />
            <KpiCard label="Missed Calls" value={phoneMetrics.missed} icon={<PhoneMissed className="h-4 w-4" />} tone="rose" />
            {backendMode === "demo" && <>
              <KpiCard label="New Callers" value={phoneMetrics.newCallers} icon={<UserPlus className="h-4 w-4" />} tone="indigo" />
              <KpiCard label="Old Callers" value={phoneMetrics.oldCallers} icon={<Users className="h-4 w-4" />} tone="amber" />
            </>}
            <KpiCard label="Connected" value={phoneMetrics.connected} icon={<Headphones className="h-4 w-4" />} tone="emerald" />
          </div>

          <Card className="overflow-hidden">
            <CardHeader
              title="Live Calls & ACD Queues"
              subtitle="Supervisor Listen, Whisper & Barge controls"
              action={
                <div className="flex rounded-lg border border-zinc-200/80 p-0.5 dark:border-zinc-800">
                  <button
                    onClick={() => setCallSubTab("live")}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      callSubTab === "live" ? "bg-indigo-600 text-white" : "text-zinc-500"
                    }`}
                  >
                    Live Calls
                  </button>
                  <button
                    onClick={() => setCallSubTab("queue")}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      callSubTab === "queue" ? "bg-indigo-600 text-white" : "text-zinc-500"
                    }`}
                  >
                    ACD Queues ({userGroups.length})
                  </button>
                </div>
              }
            />

            {callSubTab === "live" ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                  <tr>
                    <th className="px-4 py-2.5">Contact</th>
                    <th className="px-4 py-2.5">Direction</th>
                    <th className="px-4 py-2.5">Duration</th>
                    <th className="px-4 py-2.5 text-right">Monitor Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {calls.slice(0, 5).map((call) => {
                    const contact = contacts.find((c) => c.id === call.contact_id);
                    const activeMode =
                      softphone.monitorMode?.callId === call.id
                        ? softphone.monitorMode.mode
                        : null;
                    return (
                      <tr key={call.id}>
                        <td className="px-4 py-3 font-medium">
                          {contact?.full_name || call.to_number}
                        </td>
                        <td className="px-4 py-3 capitalize">{call.direction}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {formatDuration(call.duration_sec)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <Button
                              size="sm"
                              variant={activeMode === "listen" ? "primary" : "outline"}
                              onClick={() => setMonitorMode(call.id, "listen")}
                            >
                              <Ear className="h-3.5 w-3.5" /> Listen
                            </Button>
                            <Button
                              size="sm"
                              variant={activeMode === "whisper" ? "primary" : "outline"}
                              onClick={() => setMonitorMode(call.id, "whisper")}
                            >
                              <Mic className="h-3.5 w-3.5" /> Whisper
                            </Button>
                            <Button
                              size="sm"
                              variant={activeMode === "barge" ? "danger" : "outline"}
                              onClick={() => setMonitorMode(call.id, "barge")}
                            >
                              <ShieldAlert className="h-3.5 w-3.5" /> Barge
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
                {userGroups.map((g) => (
                  <div key={g.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="font-semibold">
                        {g.name} (Ext #{g.extension_number})
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Strategy: {g.routing_strategy} • Sticky: {g.sticky_mode} • Ring: {g.ring_timeout_sec}s
                      </p>
                    </div>
                    <Badge tone="indigo">{g.member_ids.length} agents</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {backendMode === "demo" && <Card>
            <CardHeader title="Hourly Call Traffic" />
            <div className="h-64 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={HOURLY_TRAFFIC}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                  <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="calls" stroke="#4F46E5" fill="#EEF2FF" />
                  <Area type="monotone" dataKey="connected" stroke="#10B981" fill="#ECFDF5" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>}
        </div>
      )}

      {/* TAB 3: SALES */}
      {tab === "sales" && !isAgentOnly && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <KpiCard
              label="Total Pipeline"
              value={formatCurrency(pipelineValue)}
              icon={<IndianRupee className="h-5 w-5" />}
              tone="indigo"
            />
            <KpiCard
              label="Closed Won"
              value={formatCurrency(closedWonValue)}
              icon={<TrendingUp className="h-5 w-5" />}
              tone="emerald"
            />
            <KpiCard
              label="Total Deals"
              value={leads.length}
              icon={<BarChart3 className="h-5 w-5" />}
              tone="sky"
            />
            <KpiCard
              label="Win Conversion"
              value={`${leads.length ? Math.round((leads.filter((l) => l.status === "won").length / leads.length) * 100) : 0}%`}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="amber"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Lead Funnel by Stage" />
              <div className="h-64 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {funnelData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader title="Source-Wise Attribution & Rep Distribution" />
              <div className="p-4 space-y-4 text-xs">
                <div className="flex flex-wrap gap-2">
                  {sourceData.map((s) => (
                    <Badge key={s.source} tone="indigo">
                      {s.source}: {s.leads} ({formatCurrency(s.value)})
                    </Badge>
                  ))}
                </div>
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {agentDistribution.map((row) => (
                    <div key={row.agent.id} className="flex items-center justify-between py-2">
                      <span className="font-medium">{row.agent.full_name}</span>
                      <span className="font-mono text-zinc-500">
                        {row.count} leads • {row.won} won • {formatCurrency(row.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 4: CHANNELS & ADS */}
      {tab === "channels" && !isAgentOnly && backendMode === "postgres" && (
        <Card className="space-y-3 p-4">
          <h2 className="font-semibold">Workspace channels</h2>
          <div className="flex flex-wrap gap-3 text-sm text-indigo-600">
            <Link to="/channels" className="underline">Channel settings and delivery logs</Link>
            <Link to="/engage/inbox" className="underline">Open workspace inbox</Link>
          </div>
        </Card>
      )}
      {tab === "channels" && !isAgentOnly && backendMode === "demo" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
              {(["whatsapp", "email", "sms", "ads"] as const).map((ch) => (
                <button
                  key={ch}
                  onClick={() => setChannelSubTab(ch)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                    channelSubTab === ch
                      ? "bg-indigo-600 text-white"
                      : "text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>

            <div className="flex gap-1 rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
              {(["today", "week", "month", "all"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                    timeRange === r ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-500"
                  }`}
                >
                  {r === "all" ? "All-Time" : r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {currentChannelStats.kpis.map((k) => (
              <KpiCard
                key={k.label}
                label={k.label}
                value={k.value}
                sub={`${k.sub} (${timeRange})`}
                icon={<BarChart3 className="h-4 w-4" />}
                tone="indigo"
              />
            ))}
          </div>

          <Card>
            <CardHeader
              title={currentChannelStats.title}
              subtitle={`${campaigns.length} active multi-channel campaigns`}
            />
            <div className="h-64 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={currentChannelStats.chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="sent" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="engaged" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Add Lead Modal */}
      <Modal open={addLeadOpen} onClose={() => setAddLeadOpen(false)} title="Add Lead to Pipeline">
        <form onSubmit={handleCreateLead} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Contact Name</label>
            <input
              required
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              placeholder="Riya Malhotra"
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone Number</label>
            <input
              required
              value={leadPhone}
              onChange={(e) => setLeadPhone(e.target.value)}
              placeholder="+919820055555"
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Company</label>
              <input
                value={leadCompany}
                onChange={(e) => setLeadCompany(e.target.value)}
                placeholder="Vertex Labs"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Deal Value (INR)</label>
              <input
                type="number"
                value={leadValue}
                onChange={(e) => setLeadValue(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddLeadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Lead</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function ConsolidatedDashboardPage() {
  const session = useClientSession();
  const pathname = usePathname();
  if (session?.role === "manager" && pathname !== "/dashboard/agent") return <ManagerDashboard />;
  return (
    <Suspense fallback={<div className="p-6 text-xs text-zinc-500">Loading CallSync Dashboard...</div>}>
      <DashboardInner />
    </Suspense>
  );
}
