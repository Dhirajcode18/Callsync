import { createPostgresServerClient } from "@/lib/db/server";
import { createPostgresAdminClient } from "@/lib/db/admin";
import { getDemoDb, normalizePhoneNumber } from "@/lib/dal/store-fallback";
import type { ContactRow, LeadRow, LeadStageRow, OrganizationRow, SegmentRow } from "@/types/database";
import type { PostgresClient } from "@/lib/db/query";

async function resolveClient(useAdmin = false): Promise<PostgresClient | null> {
  return useAdmin ? createPostgresAdminClient() : await createPostgresServerClient();
}

export async function getOrganizationBySlug(slug: string): Promise<OrganizationRow | null> {
  const admin = createPostgresAdminClient();
  if (admin) {
    const { data } = await admin.from("organizations").select("*").eq("slug", slug).maybeSingle();
    if (data) return data as OrganizationRow;
    if (slug === "demo-org") {
      const { data: fallbackOrg } = await admin
        .from("organizations")
        .select("*")
        .eq("slug", "acme-revos")
        .maybeSingle();
      return (fallbackOrg as OrganizationRow) || null;
    }
    return null;
  }
  const db = getDemoDb();
  const matched = db.organizations.find((o) => o.slug === slug);
  if (matched) return matched;
  return slug === "demo-org" ? db.organizations[0] || null : null;
}

export async function listLeads(orgId: string): Promise<LeadRow[]> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("leads")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as LeadRow[];
  }
  return getDemoDb().leads.filter((l) => l.org_id === orgId);
}

export async function listContacts(orgId: string, search?: string): Promise<ContactRow[]> {
  const postgres = await resolveClient();
  if (postgres) {
    let query = postgres.from("contacts").select("*").eq("org_id", orgId).order("created_at", { ascending: false });
    if (search) {
      query = query.anyOf(["full_name","phone","company"],"ilike",`%${search}%`);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as ContactRow[];
  }
  const q = search?.trim().toLowerCase();
  return getDemoDb().contacts.filter((c) => {
    if (c.org_id !== orgId) return false;
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.company || "").toLowerCase().includes(q)
    );
  });
}

export async function listLeadStages(orgId: string, useAdmin = false): Promise<LeadStageRow[]> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("lead_stages")
      .select("*")
      .eq("org_id", orgId)
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as LeadStageRow[];
  }
  return getDemoDb()
    .lead_stages.filter((s) => s.org_id === orgId)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export async function listSegments(orgId: string): Promise<SegmentRow[]> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres.from("segments").select("*").eq("org_id", orgId);
    if (error) throw new Error(error.message);
    return (data || []) as SegmentRow[];
  }
  return getDemoDb().segments.filter((s) => s.org_id === orgId);
}

export async function createSegment(
  orgId: string,
  input: { name: string; description?: string; filter_rules?: Record<string, unknown> }
): Promise<SegmentRow> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("segments")
      .insert({
        org_id: orgId,
        name: input.name,
        description: input.description || null,
        filter_rules: input.filter_rules || {},
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as SegmentRow;
  }
  const seg: SegmentRow = {
    id: `seg-${Date.now().toString(36)}`,
    org_id: orgId,
    name: input.name,
    description: input.description || null,
    filter_rules: (input.filter_rules as SegmentRow["filter_rules"]) || {},
    created_at: new Date().toISOString(),
  };
  getDemoDb().segments.unshift(seg);
  return seg;
}

export async function upsertContactByPhone(
  orgId: string,
  input: {
    id?: string;
    full_name: string;
    phone: string;
    email?: string | null;
    company?: string | null;
    owner_id?: string | null;
    tags?: string[];
  },
  useAdmin = false
): Promise<{ contact: ContactRow; created: boolean }> {
  const normalizedPhone = normalizePhoneNumber(input.phone);
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data: existing } = await postgres
      .from("contacts")
      .select("*")
      .eq("org_id", orgId)
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (existing) {
      const { data: updated, error } = await postgres
        .from("contacts")
        .update({
          full_name: existing.full_name || input.full_name,
          email: existing.email || input.email || null,
          company: existing.company || input.company || null,
        })
        .eq("id", existing.id)
        .eq("org_id", orgId)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return { contact: updated as ContactRow, created: false };
    }

    const { data: inserted, error } = await postgres
      .from("contacts")
      .insert({
        ...(input.id ? { id: input.id } : {}),
        org_id: orgId,
        full_name: input.full_name,
        phone: normalizedPhone,
        email: input.email || null,
        company: input.company || null,
        owner_id: input.owner_id || null,
        tags: input.tags || [],
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return { contact: inserted as ContactRow, created: true };
  }

  const db = getDemoDb();
  const idx = db.contacts.findIndex((c) => c.org_id === orgId && c.phone === normalizedPhone);
  if (idx >= 0) {
    const existing = db.contacts[idx];
    db.contacts[idx] = {
      ...existing,
      email: existing.email || input.email || null,
      company: existing.company || input.company || null,
    };
    return { contact: db.contacts[idx], created: false };
  }

  const created: ContactRow = {
    id: `cnt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    org_id: orgId,
    segment_id: null,
    owner_id: input.owner_id || null,
    full_name: input.full_name,
    phone: normalizedPhone,
    email: input.email || null,
    company: input.company || null,
    is_customer: false,
    tags: input.tags || [],
    custom_fields: {},
    created_at: new Date().toISOString(),
  };
  db.contacts.unshift(created);
  return { contact: created, created: true };
}

export async function pickSmartAgentId(
  orgId: string,
  dealValue = 0,
  useAdmin = false
): Promise<string | null> {
  const isHotLead = dealValue >= 100000;
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data } = await postgres
      .from("users")
      .select("id, role, status")
      .eq("org_id", orgId)
      .eq("is_active", true)
      .in("status", ["available", "acw"])
      .limit(20);
    if (!data || data.length === 0) return null;
    if (isHotLead) {
      const senior = data.find((u) => u.role === "manager" || u.role === "super_admin");
      if (senior) return senior.id;
    }
    return data[Math.floor(Math.random() * data.length)].id;
  }
  const active = getDemoDb().users.filter(
    (u) => u.org_id === orgId && u.is_active && (u.status === "available" || u.status === "acw")
  );
  if (isHotLead) {
    const topAgent = active.find((u) => u.role === "manager" || u.role === "super_admin");
    if (topAgent) return topAgent.id;
  }
  return active[0]?.id || getDemoDb().users[0]?.id || null;
}

export async function pickRoundRobinAgentId(orgId: string, useAdmin = false): Promise<string | null> {
  return pickSmartAgentId(orgId, 0, useAdmin);
}

export async function createOrUpdateLead(
  orgId: string,
  input: {
    contact_id: string;
    stage_id?: string | null;
    assigned_to?: string | null;
    source?: string;
    deal_value?: number;
    duplicate_rule?: "block" | "merge" | "allow_with_flag";
  },
  useAdmin = false
): Promise<LeadRow> {
  const stages = await listLeadStages(orgId, useAdmin);
  const initialStageId = input.stage_id || stages[0]?.id || null;
  const assignedTo =
    input.assigned_to ?? (await pickSmartAgentId(orgId, input.deal_value ?? 0, useAdmin));
  const dupRule = input.duplicate_rule || "merge";

  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data: existing } = await postgres
      .from("leads")
      .select("*")
      .eq("org_id", orgId)
      .eq("contact_id", input.contact_id)
      .eq("status", "open")
      .maybeSingle();

    if (existing) {
      if (dupRule === "block") {
        return existing as LeadRow;
      }
      if (dupRule === "merge") {
        const { data: updated, error } = await postgres
          .from("leads")
          .update({
            deal_value: input.deal_value ?? existing.deal_value,
            source: input.source || existing.source,
          })
          .eq("id", existing.id)
          .eq("org_id", orgId)
          .select("*")
          .single();
        if (error) throw new Error(error.message);
        return updated as LeadRow;
      }
    }

    const { data: inserted, error } = await postgres
      .from("leads")
      .insert({
        org_id: orgId,
        contact_id: input.contact_id,
        stage_id: initialStageId,
        assigned_to: assignedTo,
        source: input.source || "manual",
        deal_value: input.deal_value ?? 0,
        status: "open",
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return inserted as LeadRow;
  }

  const db = getDemoDb();
  const existing = db.leads.find(
    (l) => l.org_id === orgId && l.contact_id === input.contact_id && l.status === "open"
  );
  if (existing) {
    if (dupRule === "block") {
      return existing;
    }
    if (dupRule === "merge") {
      existing.deal_value = input.deal_value ?? existing.deal_value;
      existing.updated_at = new Date().toISOString();
      return existing;
    }
  }

  const created: LeadRow = {
    id: `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    org_id: orgId,
    contact_id: input.contact_id,
    stage_id: initialStageId,
    assigned_to: assignedTo,
    source: input.source || "manual",
    deal_value: input.deal_value ?? 0,
    status: "open",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.leads.unshift(created);
  return created;
}

export async function updateLeadStage(
  orgId: string,
  leadId: string,
  stageId: string,
  useAdmin = false
): Promise<LeadRow | null> {
  const stages = await listLeadStages(orgId, useAdmin);
  const stage = stages.find((s) => s.id === stageId);
  const nextStatus = stage?.is_closed_won ? "won" : "open";

  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("leads")
      .update({ stage_id: stageId, status: nextStatus })
      .eq("id", leadId)
      .eq("org_id", orgId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as LeadRow) || null;
  }

  const lead = getDemoDb().leads.find((l) => l.id === leadId && l.org_id === orgId);
  if (!lead) return null;
  lead.stage_id = stageId;
  lead.status = nextStatus;
  lead.updated_at = new Date().toISOString();
  return lead;
}

export async function assignLeadToAgent(
  orgId: string,
  leadId: string,
  agentId: string,
  useAdmin = false
): Promise<LeadRow | null> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("leads")
      .update({ assigned_to: agentId })
      .eq("id", leadId)
      .eq("org_id", orgId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as LeadRow) || null;
  }
  const lead = getDemoDb().leads.find((l) => l.id === leadId && l.org_id === orgId);
  if (!lead) return null;
  lead.assigned_to = agentId;
  lead.updated_at = new Date().toISOString();
  return lead;
}
