import { createPostgresServerClient } from "@/lib/db/server";
import { createPostgresAdminClient } from "@/lib/db/admin";
import { getDemoDb } from "@/lib/dal/store-fallback";
import type {
  MessageChannel,
  MessageDirection,
  MessageRow,
  MessageStatus,
  MessageTemplateRow,
} from "@/types/database";
import type { PostgresClient } from "@/lib/db/query";

async function resolveClient(useAdmin = false): Promise<PostgresClient | null> {
  return useAdmin ? createPostgresAdminClient() : await createPostgresServerClient();
}

export async function listInboxMessages(orgId: string, contactId?: string): Promise<MessageRow[]> {
  const postgres = await resolveClient();
  if (postgres) {
    let query = postgres
      .from("messages")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: true });
    if (contactId) query = query.eq("contact_id", contactId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as MessageRow[];
  }
  return getDemoDb().messages.filter(
    (m) => m.org_id === orgId && (!contactId || m.contact_id === contactId)
  );
}

export async function createMessageRecord(
  orgId: string,
  input: {
    contact_id: string;
    assigned_agent_id?: string | null;
    channel: MessageChannel;
    direction: MessageDirection;
    provider_msg_id?: string | null;
    content: string;
    media_url?: string | null;
    status?: MessageStatus;
  },
  useAdmin = false
): Promise<MessageRow> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("messages")
      .insert({
        org_id: orgId,
        contact_id: input.contact_id,
        assigned_agent_id: input.assigned_agent_id || null,
        channel: input.channel,
        direction: input.direction,
        provider_msg_id: input.provider_msg_id || null,
        content: input.content,
        media_url: input.media_url || null,
        status: input.status || "queued",
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as MessageRow;
  }

  const created: MessageRow = {
    id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    org_id: orgId,
    contact_id: input.contact_id,
    assigned_agent_id: input.assigned_agent_id || null,
    channel: input.channel,
    direction: input.direction,
    provider_msg_id: input.provider_msg_id || null,
    content: input.content,
    media_url: input.media_url || null,
    status: input.status || "queued",
    created_at: new Date().toISOString(),
  };
  getDemoDb().messages.push(created);
  return created;
}

export async function updateMessageDeliveryStatus(
  providerMsgId: string,
  status: MessageStatus,
  useAdmin = true,
  orgId?: string
): Promise<boolean> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    if (!orgId) return false;
    const { data, error } = await postgres
      .from("messages")
      .update({ status })
      .eq("org_id", orgId)
      .eq("channel", "whatsapp")
      .eq("direction", "outbound")
      .eq("provider_msg_id", providerMsgId)
      .select("id");
    return !error && Boolean(data?.length);
  }
  const msg = getDemoDb().messages.find((m) => m.provider_msg_id === providerMsgId);
  if (msg) {
    msg.status = status;
    return true;
  }
  return false;
}

export async function listMessageTemplates(orgId: string): Promise<MessageTemplateRow[]> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("message_templates")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as MessageTemplateRow[];
  }
  return getDemoDb().message_templates.filter((t) => t.org_id === orgId);
}

export async function createMessageTemplate(
  orgId: string,
  input: {
    channel: MessageChannel;
    name: string;
    subject?: string | null;
    body: string;
    dlt_or_meta_id?: string | null;
  }
): Promise<MessageTemplateRow> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("message_templates")
      .insert({
        org_id: orgId,
        channel: input.channel,
        name: input.name,
        subject: input.subject || null,
        body: input.body,
        dlt_or_meta_id: input.dlt_or_meta_id || null,
        approval_status: "approved",
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as MessageTemplateRow;
  }
  const created: MessageTemplateRow = {
    id: `tpl-${Date.now().toString(36)}`,
    org_id: orgId,
    channel: input.channel,
    name: input.name,
    subject: input.subject || null,
    body: input.body,
    dlt_or_meta_id: input.dlt_or_meta_id || null,
    approval_status: "approved",
    created_at: new Date().toISOString(),
  };
  getDemoDb().message_templates.unshift(created);
  return created;
}
