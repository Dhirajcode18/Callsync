import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createPostgresServerClient } from "@/lib/db/server";
import { getDemoDb } from "@/lib/dal/store-fallback";

const CrmSettingsSchema = z.object({
  date_format: z.enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]),
  call_history_retention_days: z.coerce.number().min(7).max(3650),
  mask_customer_phone: z.boolean(),
  direct_whatsapp_app: z.boolean(),
  duplicate_lead_rule: z.enum(["block", "merge", "allow_with_flag"]),
  default_lead_stage_id: z.string().min(1),
  auto_lead_history_logging: z.boolean(),
  smart_hot_lead_routing: z.boolean(),
  bulk_action_batch_size: z.coerce.number().min(10).max(5000),
  default_acw_sec: z.coerce.number().min(0).max(300),
  queue_auto_distribution: z.boolean(),
  user_connect_mode: z.enum(["webrtc", "hybrid_vpn", "click_to_call"]),
  hybrid_vpn_mobile_calling: z.boolean(),
  vpa_auto_answer_global: z.boolean(),
  feedback_ivr_global: z.boolean(),
  queue_show_system: z.boolean(),
});

const LeadSourceSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(120),
  channel_type: z.string().min(2).max(60),
  roi_target: z.coerce.number().min(0).default(0),
  followup_rule: z.string().max(300).default(""),
  is_active: z.boolean().default(true),
});

const LeadStageSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(80),
  color: z.string().min(4).max(20),
  sort_order: z.coerce.number().int().min(1),
  is_closed_won: z.boolean().default(false),
  status_type: z.enum(["open", "won", "lost"]).default("open"),
  assigned_group_ids: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});

const HolidaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().min(2).max(120),
  routing_message: z.string().max(300).optional(),
});

const AiBotSchema = z.object({
  bot_type: z.enum(["chat_bot", "voice_bot"]),
  name: z.string().min(2).max(120),
  persona: z.string().min(2).max(180),
  welcome_prompt: z.string().min(2).max(500),
  handoff_threshold: z.coerce.number().min(0.1).max(1.0),
  is_active: z.boolean(),
});

export async function saveCrmSettingsAction(input: unknown) {
  const session = await requireRole(["super_admin"]);
  const parsed = CrmSettingsSchema.parse(input);
  const postgres = await createPostgresServerClient();

  if (postgres) {
    const { data: org } = await postgres
      .from("organizations")
      .select("settings")
      .eq("id", session.orgId)
      .single();
    const mergedSettings = {
      ...(org?.settings || {}),
      date_format: parsed.date_format,
      duplicate_rule: parsed.duplicate_lead_rule === "block" ? "phone" : parsed.duplicate_lead_rule,
      crm_admin: parsed,
    };
    const { error } = await postgres
      .from("organizations")
      .update({ settings: mergedSettings })
      .eq("id", session.orgId);
    if (error) return { ok: false as const, error: error.message };
  } else {
    const org = getDemoDb().organizations.find((o) => o.id === session.orgId);
    if (org) {
      org.settings = {
        ...org.settings,
        date_format: parsed.date_format,
      };
    }
  }

  return { ok: true as const, data: parsed };
}

export async function saveLeadStageAction(input: unknown) {
  const session = await requireRole(["super_admin"]);
  const parsed = LeadStageSchema.parse(input);
  const postgres = await createPostgresServerClient();

  if (postgres) {
    if (parsed.id) {
      const { data, error } = await postgres
        .from("lead_stages")
        .update({
          name: parsed.name,
          color: parsed.color,
          sort_order: parsed.sort_order,
          is_closed_won: parsed.is_closed_won,
          status_type: parsed.status_type,
          assigned_group_ids: parsed.assigned_group_ids,
          tags: parsed.tags,
        })
        .eq("id", parsed.id)
        .eq("org_id", session.orgId)
        .select("*")
        .single();
      if (error) return { ok: false as const, error: error.message };
      return { ok: true as const, data };
    }
    const { data, error } = await postgres
      .from("lead_stages")
      .insert({
        org_id: session.orgId,
        name: parsed.name,
        color: parsed.color,
        sort_order: parsed.sort_order,
        is_closed_won: parsed.is_closed_won,
        status_type: parsed.status_type,
        assigned_group_ids: parsed.assigned_group_ids,
        tags: parsed.tags,
      })
      .select("*")
      .single();
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const, data };
  }

  return { ok: true as const, data: parsed };
}

export async function saveLeadSourceAction(input: unknown) {
  const session = await requireRole(["super_admin"]);
  const parsed = LeadSourceSchema.parse(input);
  const postgres = await createPostgresServerClient();

  if (postgres) {
    const payload = {
      org_id: session.orgId,
      name: parsed.name,
      channel_type: parsed.channel_type,
      roi_target: parsed.roi_target,
      followup_rule: parsed.followup_rule,
      is_active: parsed.is_active,
    };
    const query = parsed.id
      ? postgres.from("lead_sources").update(payload).eq("id", parsed.id).eq("org_id", session.orgId)
      : postgres.from("lead_sources").insert(payload);
    const { error } = await query;
    if (error) return { ok: false as const, error: error.message };
  }

  return { ok: true as const, data: parsed };
}

export async function addOrgHolidayAction(input: unknown) {
  const session = await requireRole(["super_admin"]);
  const parsed = HolidaySchema.parse(input);
  const postgres = await createPostgresServerClient();

  if (postgres) {
    const { error } = await postgres.from("org_holidays").insert({
      org_id: session.orgId,
      holiday_date: parsed.date,
      name: parsed.name,
      routing_message: parsed.routing_message || "Closed for holiday.",
    });
    if (error) return { ok: false as const, error: error.message };
  }

  return { ok: true as const, data: parsed };
}

export async function saveAiBotConfigAction(input: unknown) {
  const session = await requireRole(["super_admin"]);
  const parsed = AiBotSchema.parse(input);
  const postgres = await createPostgresServerClient();

  if (postgres) {
    const { error } = await postgres
      .from("ai_bot_configs")
      .upsert(
        {
          org_id: session.orgId,
          bot_type: parsed.bot_type,
          name: parsed.name,
          persona: parsed.persona,
          welcome_prompt: parsed.welcome_prompt,
          handoff_threshold: parsed.handoff_threshold,
          is_active: parsed.is_active,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "org_id,bot_type" }
      );
    if (error) return { ok: false as const, error: error.message };
  }

  return { ok: true as const, data: parsed };
}
