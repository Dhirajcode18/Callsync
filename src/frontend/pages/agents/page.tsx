"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  Play,
  Power,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader, KpiCard } from "@/components/ui/primitives";
import { formatRelativeTime } from "@/lib/utils";
import type { AgentDefinition, AgentRunRecord, AutonomyMode, PendingAgentApproval } from "@/types/agents";

const MISSION_PRESETS = [
  "Show me all leads",
  "Audit overdue tasks",
  "Create follow-up task",
  "Draft WhatsApp reply",
];

const triggers: Record<string, string> = {
  lead_created: "When a new lead arrives",
  call_ended: "After a call ends",
  chat_received: "When a WhatsApp message arrives",
  ticket_sla_check: "Run manually to check tickets",
  manual_or_cron: "Run manually to review deals",
  commander_prompt: "When you give an instruction",
};

export default function AgenticMissionControlPage() {
  const { showToast, hydrateFromBackend, contacts = [] } = useRevOSStore();
  const [contactId, setContactId] = useState("");
  const [notice, setNotice] = useState("");
  const [providers, setProviders] = useState({ whatsapp: false, razorpay: false });

  const [agents, setAgents] = useState<AgentDefinition[]>([]);
  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [approvals, setApprovals] = useState<PendingAgentApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [commanderGoal, setCommanderGoal] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState("agent-supervisor-commander");

  const loadSnapshot = useCallback(async () => {
    try {
      const res = await fetch("/api/agents");
      if (!res.ok) {
        setNotice(
          res.status === 403 ? "Workspace Admin access required." : "Unable to load workspace agents.",
        );
        return;
      }
      const json = await res.json();
      setAgents(json.agents || []);
      setProviders(json.providers || { whatsapp: false, razorpay: false });
      setRuns(json.runs || []);
      setApprovals(json.approvals || []);
    } catch {
      setNotice("Agents unavailable. Check the server connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
    const timer = window.setInterval(() => void loadSnapshot(), 15000);
    return () => window.clearInterval(timer);
  }, [loadSnapshot]);

  const handleRunAgent = async (agentId: string, objective?: string) => {
    setRunning(true);
    try {
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId,
          objective,
          context: contactId ? { contact_id: contactId } : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice(json.error || "Unable to run agent.");
        return;
      }
      if (json.run) {
        setNotice(json.run.summary);
        showToast(
          json.run.status === "awaiting_approval"
            ? `${json.run.agentName} proposed an action for approval`
            : json.run.summary,
        );
        await loadSnapshot();
        hydrateFromBackend();
      }
    } catch {
      setNotice("Could not confirm the run. Check history before retrying.");
    } finally {
      setRunning(false);
    }
  };

  const handleApproval = async (approvalId: string, decision: "approve" | "reject") => {
    const res = await fetch("/api/agents/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalId, decision }),
    });
    const json = await res.json();
    setNotice(json.executionDetail || json.error || "Decision recorded.");
    if (res.ok) {
      showToast(
        decision === "approve" ? json.executionDetail || "Decision recorded" : "Agent action rejected",
      );
      await loadSnapshot();
      hydrateFromBackend();
    }
  };

  const handleConfigChange = async (
    agentId: string,
    patch: { autonomyMode?: AutonomyMode; isActive?: boolean },
  ) => {
    const res = await fetch("/api/agents/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId, ...patch }),
    });
    if (!res.ok) {
      setNotice("Configuration could not be saved.");
      return;
    }
    if (res.ok) {
      showToast("Agent configuration updated");
      setNotice("Agent configuration updated.");
      await loadSnapshot();
    }
  };

  const pendingApprovals = approvals.filter((a) => a.status === "pending");
  const totalActions = agents.reduce((s, a) => s + a.actionsExecuted, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">AI Agents</h1>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            WhatsApp {providers.whatsapp ? "configured" : "saves messages locally"} · Razorpay{" "}
            {providers.razorpay ? "configured" : "not connected"}
          </p>
        </div>
        <Link
          to="/agents/voice"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Agent Studio
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Agents"
          value={agents.filter((a) => a.isActive).length}
          sub={`${agents.length} agents in this workspace`}
          icon={<Bot className="h-5 w-5" />}
          tone="indigo"
        />
        <KpiCard
          label="Executed Actions"
          value={totalActions}
          sub="Across all agents"
          icon={<Cpu className="h-5 w-5" />}
          tone="emerald"
        />
        <KpiCard
          label="Pending Approvals"
          value={pendingApprovals.length}
          sub="Waiting for your review"
          icon={<ShieldAlert className="h-5 w-5" />}
          tone="amber"
        />
        <KpiCard
          label="Logged Runs"
          value={agents.reduce((n, a) => n + a.runsCount, 0)}
          sub="All time"
          icon={<Clock className="h-5 w-5" />}
          tone="sky"
        />
      </div>

      {/* Natural-Language Commander Bar */}
      <Card className="p-5 space-y-3 border-indigo-200/80 dark:border-indigo-900/60">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          <Sparkles className="h-4 w-4" />
          Give an agent a task
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!commanderGoal.trim()) return;
            handleRunAgent(selectedAgentId, commanderGoal.trim());
            setCommanderGoal("");
          }}
          className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.6fr_auto]"
        >
          <label className="grid min-w-0 gap-1 text-xs font-medium">
            Agent
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="h-10 rounded-lg border border-zinc-200/80 bg-white px-3 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-900"
            >
              {agents.map((a) => (
                <option disabled={!a.isActive} key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-medium">
            Contact (optional)
            <select
              aria-label="Contact for commands and Run Now"
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="h-10 w-full min-w-0 rounded-lg border border-zinc-200 px-3 text-xs dark:bg-zinc-900"
            >
              <option value="">{contacts.length ? "Choose a contact" : "No contacts yet"}</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} · {c.phone}
                </option>
              ))}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-medium">
            What should the agent do?
            <input
              value={commanderGoal}
              onChange={(e) => setCommanderGoal(e.target.value)}
              placeholder="e.g. Create follow-up task"
              className="w-full min-w-0 h-10 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3.5 text-xs focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
            />
          </label>
          <Button
            type="submit"
            disabled={
              running || !commanderGoal.trim() || !agents.find((a) => a.id === selectedAgentId)?.isActive
            }
            className="h-10"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Run task
          </Button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {MISSION_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCommanderGoal(preset)}
              className="rounded-full border border-zinc-200/80 bg-zinc-50 px-3 py-1 text-[11px] font-medium text-zinc-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-500">
          {contacts.length ? (
            "Choose a contact above for customer tasks. Run Now uses the same contact."
          ) : (
            <>
              You can create a general task now. For a customer task,{" "}
              <Link className="font-medium text-indigo-600 underline" to="/crm/contacts">
                add a contact
              </Link>{" "}
              first.
            </>
          )}
        </p>
      </Card>
      {notice && (
        <div
          role="status"
          className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-950 break-words"
        >
          {notice}
        </div>
      )}
      {/* Needs your approval */}
      {pendingApprovals.length > 0 && (
        <Card className="overflow-hidden border-amber-200/80 dark:border-amber-900/60">
          <CardHeader
            title={`Human-in-the-Loop Approval Queue (${pendingApprovals.length})`}
            subtitle="Check the details before approving."
          />
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {pendingApprovals.map((apr) => (
              <div
                key={apr.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 bg-amber-50/30 dark:bg-amber-950/10"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <Badge tone="amber">{apr.agentName}</Badge>
                    <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {apr.toolName.replaceAll("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300">{apr.rationale}</p>
                  <pre className="whitespace-pre-wrap break-words rounded-lg bg-white border border-zinc-200/80 px-2.5 py-1.5 font-mono text-[10px] text-zinc-600 overflow-x-auto dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                    {Object.entries(apr.toolArgs)
                      .filter(
                        ([key, value]) =>
                          value && !["contact", "lead", "tool", "stage", "tickets"].includes(key),
                      )
                      .map(([key, value]) => key + "  " + String(value))
                      .join("\n")}
                  </pre>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleApproval(apr.id, "reject")}>
                    <XCircle className="h-3.5 w-3.5 text-rose-600" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    disabled={!agents.find((a) => a.id === apr.agentId)?.isActive}
                    onClick={() => handleApproval(apr.id, "approve")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Execute
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <p className="text-xs text-zinc-500">
        Automatic agents can make changes immediately. Ask before acting and Co-Pilot wait for approval.
        Payment links always need approval.
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <Card className="p-6 text-xs text-zinc-500">Loading agents...</Card>
        ) : (
          agents.map((agent) => (
            <Card key={agent.id} className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{agent.name}</h3>
                      <p className="text-[11px] text-zinc-500">
                        {triggers[agent.triggerEvent] ?? agent.roleTitle}
                      </p>
                    </div>
                  </div>
                  <Badge tone={agent.isActive ? "emerald" : "slate"}>
                    {agent.isActive ? "Active" : "Paused"}
                  </Badge>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {agent.description}
                </p>

                <details className="text-xs text-zinc-500">
                  <summary className="cursor-pointer">What this agent can do</summary>
                  <ul className="mt-1 list-disc pl-4">
                    {agent.allowedTools.map((t) => (
                      <li key={t}>{t.replaceAll("_", " ")}</li>
                    ))}
                  </ul>
                </details>
              </div>

              <div className="space-y-2.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <select
                    aria-label={agent.name + " approval mode"}
                    value={agent.autonomyMode}
                    onChange={(e) =>
                      handleConfigChange(agent.id, {
                        autonomyMode: e.target.value as AutonomyMode,
                      })
                    }
                    className="rounded-lg border border-zinc-200/80 bg-white px-2 py-1 text-[11px] font-medium dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <option value="autonomous">Automatic</option>
                    <option value="human_in_loop">Ask before acting</option>
                    <option value="copilot">Co-Pilot (review)</option>
                  </select>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {agent.runsCount} runs • {agent.actionsExecuted} actions
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleConfigChange(agent.id, { isActive: !agent.isActive })}
                  >
                    <Power className="h-3 w-3" />
                    {agent.isActive ? "Pause" : "Enable"}
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={running || !agent.isActive}
                    onClick={() => handleRunAgent(agent.id)}
                  >
                    <Play className="h-3 w-3" />
                    Run Now
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Auditable Agent Run Traces */}
      <Card className="overflow-hidden">
        <CardHeader title="Agent activity history" subtitle="Recent tasks and results" />
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {runs.map((run) => (
            <div key={run.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      run.status === "completed"
                        ? "emerald"
                        : run.status === "awaiting_approval"
                          ? "amber"
                          : "rose"
                    }
                  >
                    {run.status.replace("_", " ")}
                  </Badge>
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {run.agentName}
                  </span>

                  <span className="text-xs font-medium">{run.summary}</span>
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  {formatRelativeTime(run.createdAt)}
                </span>
              </div>

              <details>
                <summary className="cursor-pointer text-xs text-zinc-500">View details</summary>
                <p className="my-2 text-xs">{run.objective}</p>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                  {run.steps.map((st) => (
                    <div
                      key={st.step + st.title}
                      className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-2.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/50"
                    >
                      <p className="font-mono text-[10px] uppercase text-indigo-600">
                        Step {st.step} • {st.kind}
                      </p>
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">{st.title}</p>
                      <p className="text-zinc-500 mt-0.5 leading-snug">{st.detail}</p>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
