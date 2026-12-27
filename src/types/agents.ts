export type AutonomyMode = "autonomous" | "human_in_loop" | "copilot";

export type AgentToolName =
  | "search_leads_and_contacts"
  | "create_followup_task"
  | "send_whatsapp_reply"
  | "update_lead_stage"
  | "create_or_escalate_ticket"
  | "generate_payment_link"
  | "audit_overdue_operations";

export interface AgentDefinition {
  id: string;
  name: string;
  roleTitle: string;
  description: string;
  triggerEvent: string;
  autonomyMode: AutonomyMode;
  isActive: boolean;
  allowedTools: AgentToolName[];
  systemGoal: string;
  runsCount: number;
  actionsExecuted: number;
}

export interface AgentStepTrace {
  step: number;
  kind: "thought" | "tool_call" | "observation" | "approval_required" | "final";
  title: string;
  detail: string;
  toolName?: AgentToolName;
  toolArgs?: Record<string, unknown>;
  timestamp: string;
}

export interface PendingAgentApproval {
  id: string;
  orgId: string;
  agentId: string;
  agentName: string;
  toolName: AgentToolName;
  toolArgs: Record<string, unknown>;
  rationale: string;
  status: "pending" | "approved" | "rejected" | "failed";
  createdAt: string;
  resolvedAt?: string;
}

export interface AgentRunRecord {
  id: string;
  orgId: string;
  agentId: string;
  agentName: string;
  objective: string;
  autonomyMode: AutonomyMode;
  status: "completed" | "awaiting_approval" | "failed" | "rejected";
  steps: AgentStepTrace[];
  summary: string;
  createdAt: string;
}
