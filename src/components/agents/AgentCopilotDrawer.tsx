"use client";

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, CheckCircle2, Loader2, Send, Sparkles, X, XCircle } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button } from "@/components/ui/primitives";
import type { AgentRunRecord, PendingAgentApproval } from "@/types/agents";

export function AgentCopilotDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { showToast, hydrateFromBackend } = useRevOSStore();
  const [prompt, setPrompt] = useState("");
  const [running, setRunning] = useState(false);
  const [latestRun, setLatestRun] = useState<AgentRunRecord | null>(null);
  const [approvals, setApprovals] = useState<PendingAgentApproval[]>([]);

  const refreshApprovals = async () => {
    const res = await fetch("/api/agents").catch(() => null);
    if (!res || !res.ok) return;
    const json = await res.json();
    setApprovals((json.approvals || []).filter((a: PendingAgentApproval) => a.status === "pending"));
    setLatestRun((prev) => prev || json.runs?.[0] || null);
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/agents")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json || cancelled) return;
        setApprovals((json.approvals || []).filter((a: PendingAgentApproval) => a.status === "pending"));
        setLatestRun((prev) => prev || json.runs?.[0] || null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const runCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setRunning(true);
    try {
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: "agent-supervisor-commander",
          objective: prompt.trim(),
        }),
      });
      const json = await res.json();
      if(!res.ok) showToast(json.error || "Command failed");
      if (res.ok && json.run) {
        setLatestRun(json.run);
        setPrompt("");
        showToast(json.run.summary);
        hydrateFromBackend();
        await refreshApprovals();
      }
    } finally {
      setRunning(false);
    }
  };

  const resolve = async (id: string, decision: "approve" | "reject") => {
    const res = await fetch("/api/agents/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalId: id, decision }),
    });
    if (res.ok) {
      showToast((await res.json()).executionDetail);
      hydrateFromBackend();
      await refreshApprovals();
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-zinc-950/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-[#111215]">
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-600 p-1.5 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">CallSync AI Co-Pilot</h3>
              <p className="text-[11px] text-zinc-500">Autonomous multi-agent supervisor</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {approvals.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                Pending Approvals ({approvals.length})
              </p>
              {approvals.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 space-y-2 text-xs dark:border-amber-900 dark:bg-amber-950/20"
                >
                  <div className="flex items-center justify-between">
                    <Badge tone="amber">{a.agentName}</Badge>
                    <span className="font-mono text-[10px]">{a.toolName}</span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-300">{a.rationale}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => resolve(a.id, "reject")}>
                      <XCircle className="h-3 w-3 text-rose-600" /> Reject
                    </Button>
                    <Button size="sm" className="flex-1" onClick={() => resolve(a.id, "approve")}>
                      <CheckCircle2 className="h-3 w-3" /> Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {latestRun && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Latest Execution Trace
                </p>
                <Badge tone="emerald">{latestRun.status}</Badge>
              </div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {latestRun.objective}
              </p>
              <div className="space-y-2">
                {latestRun.steps.map((s) => (
                  <div
                    key={s.step + s.title}
                    className="rounded-lg border border-zinc-200/80 bg-zinc-50 p-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <p className="font-mono text-[10px] text-indigo-600 uppercase">
                      Step {s.step} • {s.kind}
                    </p>
                    <p className="font-medium mt-0.5">{s.title}</p>
                    <p className="text-zinc-500 text-[11px] mt-0.5">{s.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-zinc-200/80 p-4 space-y-2.5 dark:border-zinc-800">
          <form onSubmit={runCommand} className="flex gap-2">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask AI agents to qualify, message, or audit..."
              className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
            <Button type="submit" disabled={running}>
              {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </Button>
          </form>
          <Link
            to="/agents"
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Open Full Agent Fleet Mission Control →
          </Link>
        </div>
      </div>
    </div>
  );
}
