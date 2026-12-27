import { createPostgresServerClient } from "@/lib/db/server";
import { createPostgresAdminClient } from "@/lib/db/admin";
import { getDemoDb, normalizePhoneNumber } from "@/lib/dal/store-fallback";
import type {
  BlockedNumberRow,
  CallDirection,
  CallRow,
  CallStatus,
  DidNumberRow,
  IvrFlowRow,
  Sentiment,
  StickyMode,
  UserGroupRow,
} from "@/types/database";
import type { PostgresClient } from "@/lib/db/query";

async function resolveClient(useAdmin = false): Promise<PostgresClient | null> {
  return useAdmin ? createPostgresAdminClient() : await createPostgresServerClient();
}

export async function listCalls(orgId: string): Promise<CallRow[]> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("calls")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as CallRow[];
  }
  return getDemoDb().calls.filter((c) => c.org_id === orgId);
}

export async function upsertCallRecord(
  orgId: string,
  input: {
    provider_call_sid: string;
    from_number: string;
    to_number: string;
    direction?: CallDirection;
    status?: CallStatus;
    duration_sec?: number;
    recording_url?: string | null;
    transcript?: string | null;
    sentiment?: Sentiment | null;
    ai_summary?: string | null;
    disposition?: string | null;
    notes?: string | null;
    contact_id?: string | null;
    lead_id?: string | null;
    agent_id?: string | null;
  },
  useAdmin = false
): Promise<CallRow> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("calls")
      .upsert(
        {
          org_id: orgId,
          provider_call_sid: input.provider_call_sid,
          from_number: input.from_number,
          to_number: input.to_number,
          direction: input.direction || "inbound",
          status: input.status || "initiated",
          duration_sec: input.duration_sec ?? 0,
          recording_url: input.recording_url ?? null,
          transcript: input.transcript ?? null,
          sentiment: input.sentiment ?? null,
          ai_summary: input.ai_summary ?? null,
          disposition: input.disposition ?? null,
          notes: input.notes ?? null,
          contact_id: input.contact_id ?? null,
          lead_id: input.lead_id ?? null,
          agent_id: input.agent_id ?? null,
        },
        { onConflict: "provider_call_sid" }
      )
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as CallRow;
  }

  const db = getDemoDb();
  const existing = db.calls.find(
    (c) => c.org_id === orgId && c.provider_call_sid === input.provider_call_sid
  );
  if (existing) {
    Object.assign(existing, {
      status: input.status ?? existing.status,
      duration_sec: input.duration_sec ?? existing.duration_sec,
      recording_url: input.recording_url !== undefined ? input.recording_url : existing.recording_url,
      transcript: input.transcript !== undefined ? input.transcript : existing.transcript,
      sentiment: input.sentiment !== undefined ? input.sentiment : existing.sentiment,
      ai_summary: input.ai_summary !== undefined ? input.ai_summary : existing.ai_summary,
      disposition: input.disposition !== undefined ? input.disposition : existing.disposition,
      notes: input.notes !== undefined ? input.notes : existing.notes,
    });
    return existing;
  }

  const created: CallRow = {
    id: `call-${Date.now().toString(36)}`,
    org_id: orgId,
    contact_id: input.contact_id ?? null,
    lead_id: input.lead_id ?? null,
    agent_id: input.agent_id ?? null,
    provider_call_sid: input.provider_call_sid,
    direction: input.direction || "inbound",
    from_number: input.from_number,
    to_number: input.to_number,
    status: input.status || "initiated",
    duration_sec: input.duration_sec ?? 0,
    recording_url: input.recording_url ?? null,
    transcript: input.transcript ?? null,
    sentiment: input.sentiment ?? null,
    ai_summary: input.ai_summary ?? null,
    disposition: input.disposition ?? null,
    notes: input.notes ?? null,
    created_at: new Date().toISOString(),
  };
  db.calls.unshift(created);
  return created;
}

export async function findDidByPhoneNumber(phone: string, useAdmin = true): Promise<DidNumberRow | null> {
  const normalized = normalizePhoneNumber(phone);
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data } = await postgres
      .from("did_numbers")
      .select("*")
      .eq("phone_number", normalized)
      .maybeSingle();
    return (data as DidNumberRow) || null;
  }
  return getDemoDb().did_numbers.find((d) => d.phone_number === normalized) || null;
}

export async function isNumberBlocked(orgId: string, callerPhone: string, useAdmin = true): Promise<boolean> {
  const normalized = normalizePhoneNumber(callerPhone);
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data } = await postgres
      .from("blocked_numbers")
      .select("id")
      .eq("org_id", orgId)
      .eq("phone_number", normalized)
      .limit(1);
    return Boolean(data && data.length > 0);
  }
  return getDemoDb().blocked_numbers.some(
    (b) => b.org_id === orgId && b.phone_number === normalized
  );
}

export async function findStickyAgentId(
  orgId: string,
  callerPhone: string,
  stickyMode: StickyMode,
  useAdmin = true
): Promise<{ agentId: string | null; isAvailable: boolean }> {
  const normalized = normalizePhoneNumber(callerPhone);
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data: priorCalls } = await postgres
      .from("calls")
      .select("agent_id")
      .eq("org_id", orgId)
      .anyOf(["from_number","to_number"],"=",normalized)
      .not("agent_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1);

    const agentId = priorCalls?.[0]?.agent_id || null;
    if (!agentId) return { agentId: null, isAvailable: false };

    const { data: agent } = await postgres
      .from("users")
      .select("status, is_active")
      .eq("id", agentId)
      .eq("org_id", orgId)
      .maybeSingle();

    const isAvailable = Boolean(agent?.is_active && agent?.status === "available");
    if (stickyMode === "loosely_bind" && !isAvailable) {
      return { agentId: null, isAvailable: false };
    }
    return { agentId, isAvailable };
  }

  const db = getDemoDb();
  const prior = db.calls.find(
    (c) => c.org_id === orgId && (c.from_number === normalized || c.to_number === normalized) && c.agent_id
  );
  if (!prior?.agent_id) return { agentId: null, isAvailable: false };
  const agent = db.users.find((u) => u.id === prior.agent_id && u.org_id === orgId);
  const isAvailable = Boolean(agent?.is_active && agent?.status === "available");
  if (stickyMode === "loosely_bind" && !isAvailable) {
    return { agentId: null, isAvailable: false };
  }
  return { agentId: prior.agent_id, isAvailable };
}

export async function getUserGroupById(orgId: string, groupId: string, useAdmin = true): Promise<UserGroupRow | null> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data } = await postgres
      .from("user_groups")
      .select("*")
      .eq("org_id", orgId)
      .eq("id", groupId)
      .maybeSingle();
    return (data as UserGroupRow) || null;
  }
  return getDemoDb().user_groups.find((g) => g.org_id === orgId && g.id === groupId) || null;
}

export async function updateDidRouting(
  orgId: string,
  didId: string,
  patch: Partial<Pick<DidNumberRow, "route_type" | "route_target_id" | "business_hours" | "holidays">>
): Promise<DidNumberRow | null> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("did_numbers")
      .update(patch)
      .eq("id", didId)
      .eq("org_id", orgId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as DidNumberRow) || null;
  }
  const did = getDemoDb().did_numbers.find((d) => d.id === didId && d.org_id === orgId);
  if (!did) return null;
  Object.assign(did, patch);
  return did;
}

export async function saveIvrFlow(
  orgId: string,
  flow: { id?: string; name: string; description?: string; nodes_json: unknown[]; edges_json: unknown[] }
): Promise<IvrFlowRow> {
  const postgres = await resolveClient();
  if (postgres) {
    const payload = {
      ...(flow.id ? { id: flow.id } : {}),
      org_id: orgId,
      name: flow.name,
      description: flow.description || null,
      nodes_json: flow.nodes_json,
      edges_json: flow.edges_json,
    };
    const { data, error } = await postgres.from("ivr_flows").upsert(payload).select("*").single();
    if (error) throw new Error(error.message);
    return data as IvrFlowRow;
  }
  const db = getDemoDb();
  const existing = flow.id ? db.ivr_flows.find((f) => f.id === flow.id && f.org_id === orgId) : null;
  if (existing) {
    existing.name = flow.name;
    existing.nodes_json = flow.nodes_json as IvrFlowRow["nodes_json"];
    existing.edges_json = flow.edges_json as IvrFlowRow["edges_json"];
    return existing;
  }
  const created: IvrFlowRow = {
    id: `ivr-${Date.now().toString(36)}`,
    org_id: orgId,
    name: flow.name,
    description: flow.description || null,
    nodes_json: flow.nodes_json as IvrFlowRow["nodes_json"],
    edges_json: flow.edges_json as IvrFlowRow["edges_json"],
    created_at: new Date().toISOString(),
  };
  db.ivr_flows.unshift(created);
  return created;
}

export async function addBlockedNumber(
  orgId: string,
  phoneNumber: string,
  reason?: string
): Promise<BlockedNumberRow> {
  const normalized = normalizePhoneNumber(phoneNumber);
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("blocked_numbers")
      .upsert({ org_id: orgId, phone_number: normalized, reason: reason || null }, { onConflict: "org_id,phone_number" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as BlockedNumberRow;
  }
  const created: BlockedNumberRow = {
    id: `blk-${Date.now().toString(36)}`,
    org_id: orgId,
    phone_number: normalized,
    reason: reason || null,
    created_at: new Date().toISOString(),
  };
  getDemoDb().blocked_numbers.unshift(created);
  return created;
}
