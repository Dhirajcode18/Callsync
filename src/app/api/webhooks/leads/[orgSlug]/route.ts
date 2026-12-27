import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createOrUpdateLead,
  getOrganizationBySlug,
  upsertContactByPhone,
} from "@/lib/dal/leads";
import { normalizePhoneNumber } from "@/lib/dal/store-fallback";
import { enqueueBackgroundJob } from "@/lib/jobs/runner";
import { evaluateWorkflows } from "@/lib/workflows/engine";
import { runAutonomousAgent } from "@/lib/agents/agent-engine";

const InboundLeadSchema = z.object({
  full_name: z.string().min(1).max(160).optional(),
  name: z.string().min(1).max(160).optional(),
  phone: z.string().min(6).max(30).optional(),
  mobile: z.string().min(6).max(30).optional(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  company: z.string().max(160).optional().nullable(),
  source: z.string().max(60).optional(),
  deal_value: z.coerce.number().min(0).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ orgSlug: string }> }
) {
  try {
    const { orgSlug } = await context.params;
    const configuredSecret = process.env.REVOS_WEBHOOK_SECRET;
    const providedSecret = req.headers.get("x-webhook-secret");

    if (
      configuredSecret &&
      !configuredSecret.includes("_dev") &&
      providedSecret !== configuredSecret
    ) {
      return NextResponse.json({ error: "Invalid webhook secret" }, { status: 401 });
    }

    const org = await getOrganizationBySlug(orgSlug);
    if (!org) {
      return NextResponse.json({ error: `Organization '${orgSlug}' not found` }, { status: 404 });
    }

    const url = new URL(req.url);
    const raw = await req.json().catch(() => ({}));
    const parsed = InboundLeadSchema.parse(raw);

    const rawPhone = parsed.phone || parsed.mobile || "";
    const normalizedPhone = normalizePhoneNumber(rawPhone);
    if (!normalizedPhone || normalizedPhone.length < 8) {
      return NextResponse.json({ error: "Valid phone number is required" }, { status: 400 });
    }

    const fullName = parsed.full_name || parsed.name || "Inbound Lead";
    const source = url.searchParams.get("source") || parsed.source || "webhook";
    const dealValue = parsed.deal_value ?? 50000;
    const orgSettings = (org.settings || {}) as Record<string, unknown>;
    const crmAdmin = (orgSettings.crm_admin || {}) as Record<string, unknown>;
    const duplicateRule = (
      crmAdmin.duplicate_lead_rule === "block" ||
      crmAdmin.duplicate_lead_rule === "merge" ||
      crmAdmin.duplicate_lead_rule === "allow_with_flag"
        ? crmAdmin.duplicate_lead_rule
        : "merge"
    ) as "block" | "merge" | "allow_with_flag";

    const { contact, created } = await upsertContactByPhone(
      org.id,
      {
        full_name: fullName,
        phone: normalizedPhone,
        email: parsed.email || null,
        company: parsed.company || null,
        tags: ["webhook", source, ...(dealValue >= 100000 ? ["hot-priority"] : [])],
      },
      true
    );

    const lead = await createOrUpdateLead(
      org.id,
      {
        contact_id: contact.id,
        source,
        deal_value: dealValue,
        duplicate_rule: duplicateRule,
      },
      true
    );

    const job = enqueueBackgroundJob(
      "lead_created_workflows",
      async () => {
        await evaluateWorkflows({
          orgId: org.id,
          module: "lead",
          triggerEvent: "lead_created",
          payload: {
            contact_id: contact.id,
            lead_id: lead.id,
            source,
            deal_value: lead.deal_value,
            phone: contact.phone,
          },
        });
        await runAutonomousAgent({
          orgId: org.id,
          agentId: "agent-sdr-concierge", eventKey: "lead:"+lead.id, requireReview: !configuredSecret || configuredSecret.includes("_dev"),
          objective: `Qualify inbound ${source} lead ${contact.full_name} and send welcome WhatsApp outreach`,
          context: { contact_id: contact.id, lead_id: lead.id, source },
        });
      },
      { idempotencyKey: `lead_wh:${org.id}:${lead.id}:${source}` }
    );

    return NextResponse.json(
      {
        ok: true,
        orgSlug,
        contactId: contact.id,
        leadId: lead.id,
        createdContact: created,
        deduplicationRule: duplicateRule,
        routedTo: lead.assigned_to,
        source,
        workflowTriggered: "lead_created",
        backgroundJob: job,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid lead webhook payload", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
