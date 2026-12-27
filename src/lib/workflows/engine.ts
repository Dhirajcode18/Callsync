import { createMessageRecord } from "@/lib/dal/messages";
import { assignLeadToAgent, pickRoundRobinAgentId, updateLeadStage } from "@/lib/dal/leads";
import { createTask, createTicket, listActiveWorkflows } from "@/lib/dal/operations";
import type { WorkflowAction, WorkflowCondition, WorkflowModule, WorkflowRow } from "@/types/database";

export interface WorkflowEvaluationInput {
  orgId: string;
  module: WorkflowModule;
  triggerEvent: string;
  payload: Record<string, unknown>;
  overrideRules?: WorkflowRow[];
}

export interface WorkflowExecutionReport {
  matchedRuleCount: number;
  executedActions: Array<{
    ruleId: string;
    ruleName: string;
    actionType: string;
    status: "executed" | "skipped";
    detail?: string;
  }>;
}

export function evaluateConditions(
  conditions: WorkflowCondition[] | undefined,
  payload: Record<string, unknown>
): boolean {
  if (!conditions || conditions.length === 0) return true;

  return conditions.every((cond) => {
    const rawVal = payload[cond.field];
    const actual = rawVal === undefined || rawVal === null ? "" : String(rawVal).toLowerCase();

    if (cond.op === "equals") {
      return actual === String(cond.value).toLowerCase();
    }
    if (cond.op === "not_equals") {
      return actual !== String(cond.value).toLowerCase();
    }
    if (cond.op === "contains") {
      return actual.includes(String(cond.value).toLowerCase());
    }
    if (cond.op === "in") {
      const list = Array.isArray(cond.value)
        ? cond.value.map((v) => String(v).toLowerCase())
        : String(cond.value)
            .split(",")
            .map((v) => v.trim().toLowerCase());
      return list.includes(actual);
    }
    return false;
  });
}

async function executeAction(
  orgId: string,
  action: WorkflowAction,
  payload: Record<string, unknown>
): Promise<string> {
  const contactId = payload.contact_id ? String(payload.contact_id) : null;
  const leadId = payload.lead_id ? String(payload.lead_id) : null;

  switch (action.type) {
    case "send_whatsapp":
    case "send_sms":
    case "send_email": {
      if (!contactId) return "No contact_id in payload; skipped message log";
      const channel =
        action.type === "send_whatsapp"
          ? "whatsapp"
          : action.type === "send_sms"
            ? "sms"
            : "email";
      const tplName = action.template || String(action.config?.template || "automated_followup");
      await createMessageRecord(
        orgId,
        {
          contact_id: contactId,
          channel,
          direction: "outbound",
          provider_msg_id: null,
          content: `[Automated ${channel.toUpperCase()} via template: ${tplName}]`,
          status: "queued",
        },
        true
      );
      return `Dispatched ${channel} template ${tplName}`;
    }

    case "create_task": {
      const dueMins = Number(action.due_minutes || action.config?.due_minutes || 30);
      const dueAt = new Date(Date.now() + dueMins * 60_000).toISOString();
      const title = action.title || String(action.config?.title || "Automated Follow-up");
      await createTask(
        orgId,
        {
          contact_id: contactId,
          lead_id: leadId,
          title,
          task_type: "follow_up",
          due_at: dueAt,
        },
        true
      );
      return `Created task "${title}"`;
    }

    case "create_ticket": {
      if (!contactId) return "No contact_id in payload; skipped ticket";
      await createTicket(
        orgId,
        {
          contact_id: contactId,
          subject: action.title || "Automated Escalation Ticket",
          issue_type: "workflow",
          priority: "high",
        },
        true
      );
      return "Created support ticket";
    }

    case "assign_user": {
      if (!leadId) return "No lead_id in payload; skipped assignment";
      const agentId = await pickRoundRobinAgentId(orgId, true);
      if (agentId) {
        await assignLeadToAgent(orgId, leadId, agentId, true);
        return `Assigned lead ${leadId} to agent ${agentId}`;
      }
      return "No active agent available";
    }

    case "update_lead_stage": {
      const stageId = action.stage_id || String(action.config?.stage_id || "");
      if (leadId && stageId) {
        await updateLeadStage(orgId, leadId, stageId, true);
        return `Updated lead ${leadId} stage to ${stageId}`;
      }
      return "Missing lead_id or stage_id";
    }

    default:
      return "Unsupported action";
  }
}

export async function evaluateWorkflows(
  input: WorkflowEvaluationInput
): Promise<WorkflowExecutionReport> {
  const rules =
    input.overrideRules ??
    (await listActiveWorkflows(input.orgId, input.module, input.triggerEvent, true));

  const report: WorkflowExecutionReport = {
    matchedRuleCount: 0,
    executedActions: [],
  };

  for (const rule of rules) {
    if (!rule.is_active) continue;
    const matched = evaluateConditions(rule.conditions_json, input.payload);
    if (!matched) continue;

    report.matchedRuleCount++;
    for (const action of rule.actions_json || []) {
      const detail = await executeAction(input.orgId, action, input.payload);
      report.executedActions.push({
        ruleId: rule.id,
        ruleName: rule.name,
        actionType: action.type,
        status: "executed",
        detail,
      });
    }
  }

  return report;
}
