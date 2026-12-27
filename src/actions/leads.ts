import { z } from "zod";
import { verifySession } from "@/lib/auth/session";
import { runSafeAction } from "@/lib/actions-helper";
import {
  assignLeadToAgent,
  createOrUpdateLead,
  createSegment,
  updateLeadStage,
  upsertContactByPhone,
} from "@/lib/dal/leads";
import { bulkImportContacts, parseCsvContacts } from "@/lib/dal/import-csv";

const ContactInputSchema = z.object({
  id: z.string().optional(),
  full_name: z.string().min(1).max(150),
  phone: z.string().min(6).max(30),
  email: z.string().email().optional().nullable().or(z.literal("")),
  company: z.string().max(150).optional().nullable(),
  tags: z.array(z.string()).optional(),
});

const CreateLeadSchema = z.object({
  contact_id: z.string().min(1),
  stage_id: z.string().optional().nullable(),
  assigned_to: z.string().optional().nullable(),
  source: z.string().min(1).max(60).default("manual"),
  deal_value: z.number().min(0).default(0),
});

const MoveStageSchema = z.object({
  lead_id: z.string().min(1),
  stage_id: z.string().min(1),
});

const BulkAssignSchema = z.object({
  lead_ids: z.array(z.string().min(1)).min(1),
  agent_id: z.string().min(1),
});

const SegmentSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  filter_rules: z.record(z.string(), z.unknown()).optional(),
});

const CsvImportSchema = z.object({
  file_name: z.string().min(1).max(200),
  csv_text: z.string().min(3),
  duplicate_rule: z.enum(["skip", "update"]).default("skip"),
});

export async function createContactAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = ContactInputSchema.parse(raw);
    return upsertContactByPhone(session.orgId, {
      ...input,
      email: input.email || null,
      owner_id: session.userId,
    });
  });
}

export async function createLeadAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CreateLeadSchema.parse(raw);
    if (session.role === "manager") input.assigned_to ||= session.userId;
    return createOrUpdateLead(session.orgId, input);
  });
}

export async function moveLeadStageAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = MoveStageSchema.parse(raw);
    const updated = await updateLeadStage(session.orgId, input.lead_id, input.stage_id);
    if (!updated) throw new Error("Lead not found in tenant");
    return updated;
  });
}

export async function bulkAssignLeadsAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = BulkAssignSchema.parse(raw);
    const results = await Promise.all(
      input.lead_ids.map((id) => assignLeadToAgent(session.orgId, id, input.agent_id))
    );
    return { updatedCount: results.filter(Boolean).length };
  });
}

export async function createSegmentAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = SegmentSchema.parse(raw);
    return createSegment(session.orgId, input);
  });
}

export async function bulkImportCsvAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CsvImportSchema.parse(raw);
    const parsed = parseCsvContacts(input.csv_text);
    return bulkImportContacts(
      session.orgId,
      session.userId,
      input.file_name,
      parsed,
      input.duplicate_rule
    );
  });
}
