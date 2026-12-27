// Explicit offline sandbox. No provider calls or PostgreSQL data.
import { randomUUID } from "node:crypto";
import { getDemoDb } from "@/lib/dal/store-fallback";
import { createTask } from "@/lib/dal/operations";
import { createMessageRecord } from "@/lib/dal/messages";
import { INITIAL_AGENTS } from "./definitions";
import type { AgentRunRecord, PendingAgentApproval, AgentDefinition } from "@/types/agents";
import type { Input } from "./fleet-tools";

type State = { agents: AgentDefinition[]; runs: AgentRunRecord[]; approvals: PendingAgentApproval[] };
const memory = globalThis as typeof globalThis & { demoFleet?: Map<string, State> };
export function demoState(org: string): State {
  const store = (memory.demoFleet ??= new Map<string, State>());
  if (!store.has(org)) store.set(org, { agents: structuredClone(INITIAL_AGENTS), runs: [], approvals: [] });
  return store.get(org)!;
}
export function demoConfig(org: string, id: string, patch: Partial<AgentDefinition>) {
  const agent = demoState(org).agents.find((a) => a.id === id);
  if (!agent) return null;
  return Object.assign(agent, JSON.parse(JSON.stringify(patch)));
}
export async function demoDecision(org: string, id: string, decision: "approve" | "reject") {
  const state = demoState(org);
  const approval = state.approvals.find((x) => x.id === id && x.status === "pending");
  const run = state.runs.find((x) => x.id === id);
  const agent = state.agents.find((a) => a.id === run?.agentId);
  if (!approval || !run || !agent || (!agent.isActive && decision === "approve")) return null;
  approval.status = decision === "approve" ? "approved" : "rejected";
  approval.resolvedAt = new Date().toISOString();
  run.status = decision === "approve" ? "completed" : "rejected";
  run.summary = "Demo only. " + approval.status + " " + approval.toolName;
  if (decision === "approve") {
    const contact_id = String(approval.toolArgs.contact_id || "");
    if (approval.toolName === "create_followup_task")
      await createTask(
        org,
        { contact_id, title: "Demo follow-up", due_at: new Date(Date.now() + 3600000).toISOString() },
        true,
      );
    if (approval.toolName === "send_whatsapp_reply" && contact_id)
      await createMessageRecord(
        org,
        { contact_id, channel: "whatsapp", direction: "outbound", content: "Demo reply", status: "queued" },
        true,
      );
    agent.actionsExecuted++;
  }
  run.steps.push({
    step: 3,
    kind: "final",
    title: "Demo",
    detail: run.summary,
    timestamp: approval.resolvedAt,
  });
  return { approval, executionDetail: run.summary };
}
export async function demoRun(input: Input): Promise<AgentRunRecord> {
  const { orgId, agentId } = input;
  const state = demoState(orgId);
  const agent = state.agents.find((a) => a.id === agentId);
  if (!agent?.isActive) throw Error("Demo agent unavailable");
  const objective = input.objective || agent.systemGoal;
  const db = getDemoDb();
  const id = randomUUID(),
    createdAt = new Date().toISOString();
  const summary = "Demo only. " + db.leads.filter((l) => l.org_id === orgId).length + " leads.";
  const run: AgentRunRecord = {
    id,
    orgId,
    agentId,
    objective,
    summary,
    createdAt,
    agentName: agent.name,
    status: "completed",
    autonomyMode: agent.autonomyMode,
    steps: [
      { step: 1, kind: "thought", title: "Demo", detail: objective, timestamp: createdAt },
      { step: 2, kind: "observation", title: "Sandbox", detail: summary, timestamp: createdAt },
    ],
  };
  state.runs.unshift(run);
  agent.runsCount++;
  const toolName = /payment link/i.test(objective)
    ? "generate_payment_link"
    : /whatsapp/i.test(objective)
      ? "send_whatsapp_reply"
      : /follow.up|callback/i.test(objective)
        ? "create_followup_task"
        : undefined;
  if (toolName && agent.allowedTools.includes(toolName) && !/^show|^list/i.test(objective)) {
    state.approvals.unshift({
      id,
      agentId,
      orgId,
      agentName: agent.name,
      status: "pending",
      rationale: "Simulation only. " + objective,
      createdAt,
      toolName,
      toolArgs: { contact_id: input.context?.contact_id },
    });
    run.status = "awaiting_approval";
    if (agent.autonomyMode === "autonomous" && toolName !== "generate_payment_link")
      await demoDecision(orgId, id, "approve");
  } else run.steps.push({ step: 3, kind: "final", title: "Demo", detail: summary, timestamp: createdAt });
  return run;
}
