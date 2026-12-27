import { z } from "zod";
import { requireRole, verifySession } from "@/lib/auth/session";
import { runSafeAction } from "@/lib/actions-helper";
import {
  addBlockedNumber,
  saveIvrFlow,
  updateDidRouting,
  upsertCallRecord,
} from "@/lib/dal/calls";
import { createTask } from "@/lib/dal/operations";

const UpdateDidSchema = z.object({
  did_id: z.string().min(1),
  route_type: z.enum(["user_group", "ivr", "voicemail", "missed_call", "webhook", "ai_bot"]),
  route_target_id: z.string().optional().nullable(),
});

const SaveIvrSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(120),
  description: z.string().max(400).optional(),
  nodes_json: z.array(z.record(z.string(), z.unknown())),
  edges_json: z.array(z.record(z.string(), z.unknown())),
});

const BlockNumberSchema = z.object({
  phone_number: z.string().min(6).max(30),
  reason: z.string().max(250).optional(),
});

const DispositionSchema = z.object({
  provider_call_sid: z.string().min(1),
  from_number: z.string().min(1),
  to_number: z.string().min(1),
  disposition: z.string().min(1).max(120),
  notes: z.string().max(1000).optional(),
  contact_id: z.string().optional().nullable(),
  lead_id: z.string().optional().nullable(),
  follow_up_title: z.string().max(200).optional(),
  follow_up_at: z.string().optional(),
});

export async function updateDidRoutingAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await requireRole(["super_admin"]);
    const input = UpdateDidSchema.parse(raw);
    return updateDidRouting(session.orgId, input.did_id, {
      route_type: input.route_type,
      route_target_id: input.route_target_id ?? null,
    });
  });
}

export async function saveIvrFlowAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await requireRole(["super_admin"]);
    const input = SaveIvrSchema.parse(raw);
    return saveIvrFlow(session.orgId, input);
  });
}

export async function addBlockedNumberAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await requireRole(["super_admin"]);
    const input = BlockNumberSchema.parse(raw);
    return addBlockedNumber(session.orgId, input.phone_number, input.reason);
  });
}

export async function saveCallDispositionAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = DispositionSchema.parse(raw);

    const call = await upsertCallRecord(session.orgId, {
      provider_call_sid: input.provider_call_sid,
      from_number: input.from_number,
      to_number: input.to_number,
      agent_id: session.userId,
      contact_id: input.contact_id ?? null,
      lead_id: input.lead_id ?? null,
      status: "completed",
      disposition: input.disposition,
      notes: input.notes ?? null,
    });

    if (input.follow_up_title && input.follow_up_at) {
      await createTask(session.orgId, {
        contact_id: input.contact_id ?? null,
        lead_id: input.lead_id ?? null,
        assigned_to: session.userId,
        title: input.follow_up_title,
        task_type: "follow_up",
        due_at: input.follow_up_at,
      });
    }

    return call;
  });
}
