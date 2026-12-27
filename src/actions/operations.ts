import { z } from "zod";
import { verifySession } from "@/lib/auth/session";
import { runSafeAction } from "@/lib/actions-helper";
import {
  createCampaign,
  createProduct,
  createTask,
  createTicket,
  createWorkflowRule,
  updateTaskStatus,
  updateTicketStatus,
} from "@/lib/dal/operations";

const CreateTaskSchema = z.object({
  contact_id: z.string().optional().nullable(),
  lead_id: z.string().optional().nullable(),
  assigned_to: z.string().optional().nullable(),
  title: z.string().min(1).max(200),
  task_type: z.string().max(50).default("follow_up"),
  due_at: z.string().min(4),
});

const TaskStatusSchema = z.object({
  task_id: z.string().min(1),
  status: z.enum(["open", "completed", "overdue"]),
});

const CreateTicketSchema = z.object({
  contact_id: z.string().min(1),
  assigned_to: z.string().optional().nullable(),
  subject: z.string().min(1).max(200),
  issue_type: z.string().max(60).default("general"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  due_at: z.string().optional().nullable(),
});

const TicketStatusSchema = z.object({
  ticket_id: z.string().min(1),
  status: z.enum(["open", "pending", "closed"]),
});

const CreateProductSchema = z.object({
  name: z.string().min(1).max(160),
  sku: z.string().max(60).optional().nullable(),
  category: z.string().max(80).optional().nullable(),
  manufacturer: z.string().max(120).optional().nullable(),
  brand: z.string().max(120).optional().nullable(),
  price: z.number().min(0),
  description: z.string().max(500).optional().nullable(),
});

const CreateCampaignSchema = z.object({
  name: z.string().min(1).max(160),
  channel: z.enum(["voice_dialer", "voice_broadcast", "whatsapp", "sms", "email", "ads"]),
  dialer_mode: z.enum(["predictive", "progressive", "preview"]).optional().nullable(),
  segment_id: z.string().optional().nullable(),
  template_id: z.string().optional().nullable(),
  budget: z.number().min(0).default(0),
  scheduled_at: z.string().optional().nullable(),
});

const CreateWorkflowSchema = z.object({
  name: z.string().min(1).max(160),
  description: z.string().max(500).optional(),
  module: z.enum(["call", "lead", "chat"]),
  trigger_event: z.string().min(1).max(80),
  conditions_json: z
    .array(
      z.object({
        field: z.string(),
        op: z.enum(["equals", "not_equals", "contains", "in"]),
        value: z.union([z.string(), z.array(z.string())]),
      })
    )
    .default([]),
  actions_json: z
    .array(
      z.object({
        type: z.enum([
          "send_whatsapp",
          "send_sms",
          "send_email",
          "create_task",
          "create_ticket",
          "assign_user",
          "update_lead_stage",
        ]),
        config: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
        template: z.string().optional(),
        title: z.string().optional(),
        due_minutes: z.number().optional(),
        strategy: z.string().optional(),
        stage_id: z.string().optional(),
      })
    )
    .min(1),
});

export async function createTaskAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CreateTaskSchema.parse(raw);
    return createTask(session.orgId, {
      ...input,
      assigned_to: input.assigned_to || session.userId,
    });
  });
}

export async function updateTaskStatusAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = TaskStatusSchema.parse(raw);
    return updateTaskStatus(session.orgId, input.task_id, input.status);
  });
}

export async function createTicketAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CreateTicketSchema.parse(raw);
    return createTicket(session.orgId, {
      ...input,
      assigned_to: input.assigned_to || session.userId,
    });
  });
}

export async function updateTicketStatusAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = TicketStatusSchema.parse(raw);
    return updateTicketStatus(session.orgId, input.ticket_id, input.status);
  });
}

export async function createProductAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CreateProductSchema.parse(raw);
    return createProduct(session.orgId, input);
  });
}

export async function createCampaignAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CreateCampaignSchema.parse(raw);
    return createCampaign(session.orgId, {...input, created_by:session.userId});
  });
}

export async function createWorkflowAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CreateWorkflowSchema.parse(raw);
    return createWorkflowRule(session.orgId, input);
  });
}
