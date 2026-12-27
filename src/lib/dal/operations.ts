import { createPostgresServerClient } from "@/lib/db/server";
import { createPostgresAdminClient } from "@/lib/db/admin";
import { getDemoDb } from "@/lib/dal/store-fallback";
import type {
  CampaignChannel,
  CampaignRow,
  DialerMode,
  ProductRow,
  TaskRow,
  TaskStatus,
  TicketPriority,
  TicketRow,
  TicketStatus,
  WorkflowAction,
  WorkflowCondition,
  WorkflowModule,
  WorkflowRow,
} from "@/types/database";
import type { PostgresClient } from "@/lib/db/query";

async function resolveClient(useAdmin = false): Promise<PostgresClient | null> {
  return useAdmin ? createPostgresAdminClient() : await createPostgresServerClient();
}

export async function createTask(
  orgId: string,
  input: {
    contact_id?: string | null;
    lead_id?: string | null;
    assigned_to?: string | null;
    title: string;
    task_type?: string;
    due_at: string;
  },
  useAdmin = false
): Promise<TaskRow> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("tasks")
      .insert({
        org_id: orgId,
        contact_id: input.contact_id || null,
        lead_id: input.lead_id || null,
        assigned_to: input.assigned_to || null,
        title: input.title,
        task_type: input.task_type || "follow_up",
        due_at: input.due_at,
        status: "open",
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as TaskRow;
  }

  const created: TaskRow = {
    id: `tsk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    org_id: orgId,
    contact_id: input.contact_id || null,
    lead_id: input.lead_id || null,
    assigned_to: input.assigned_to || null,
    title: input.title,
    task_type: input.task_type || "follow_up",
    due_at: input.due_at,
    status: "open",
    completed_at: null,
    created_at: new Date().toISOString(),
  };
  getDemoDb().tasks.unshift(created);
  return created;
}

export async function updateTaskStatus(orgId: string, taskId: string, status: TaskStatus): Promise<TaskRow | null> {
  const completedAt = status === "completed" ? new Date().toISOString() : null;
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("tasks")
      .update({ status, completed_at: completedAt })
      .eq("id", taskId)
      .eq("org_id", orgId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as TaskRow) || null;
  }
  const task = getDemoDb().tasks.find((t) => t.id === taskId && t.org_id === orgId);
  if (!task) return null;
  task.status = status;
  task.completed_at = completedAt;
  return task;
}

export async function createTicket(
  orgId: string,
  input: {
    contact_id: string;
    assigned_to?: string | null;
    subject: string;
    issue_type?: string;
    priority?: TicketPriority;
    due_at?: string | null;
  },
  useAdmin = false
): Promise<TicketRow> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("tickets")
      .insert({
        org_id: orgId,
        contact_id: input.contact_id,
        assigned_to: input.assigned_to || null,
        subject: input.subject,
        issue_type: input.issue_type || "general",
        priority: input.priority || "medium",
        status: "open",
        due_at: input.due_at || null,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as TicketRow;
  }

  const created: TicketRow = {
    id: `tkt-${Date.now().toString(36)}`,
    org_id: orgId,
    contact_id: input.contact_id,
    assigned_to: input.assigned_to || null,
    subject: input.subject,
    issue_type: input.issue_type || "general",
    priority: input.priority || "medium",
    status: "open",
    due_at: input.due_at || null,
    created_at: new Date().toISOString(),
  };
  getDemoDb().tickets.unshift(created);
  return created;
}

export async function updateTicketStatus(
  orgId: string,
  ticketId: string,
  status: TicketStatus
): Promise<TicketRow | null> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("tickets")
      .update({ status })
      .eq("id", ticketId)
      .eq("org_id", orgId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as TicketRow) || null;
  }
  const ticket = getDemoDb().tickets.find((t) => t.id === ticketId && t.org_id === orgId);
  if (!ticket) return null;
  ticket.status = status;
  return ticket;
}

export async function createProduct(
  orgId: string,
  input: {
    name: string;
    sku?: string | null;
    category?: string | null;
    manufacturer?: string | null;
    brand?: string | null;
    price: number;
    description?: string | null;
  }
): Promise<ProductRow> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("products")
      .insert({ org_id: orgId, ...input, is_active: true })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ProductRow;
  }
  const created: ProductRow = {
    id: `prd-${Date.now().toString(36)}`,
    org_id: orgId,
    name: input.name,
    sku: input.sku || null,
    category: input.category || null,
    manufacturer: input.manufacturer || null,
    brand: input.brand || null,
    price: input.price,
    description: input.description || null,
    is_active: true,
    created_at: new Date().toISOString(),
  };
  getDemoDb().products.unshift(created);
  return created;
}

export async function createCampaign(
  orgId: string,
  input: {
    name: string;
    channel: CampaignChannel;
    created_by?: string;
    dialer_mode?: DialerMode | null;
    segment_id?: string | null;
    template_id?: string | null;
    budget?: number;
    scheduled_at?: string | null;
  }
): Promise<CampaignRow> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("campaigns")
      .insert({
        org_id: orgId,
        name: input.name,
        channel: input.channel,
        created_by: input.created_by,
        dialer_mode: input.dialer_mode || null,
        segment_id: input.segment_id || null,
        template_id: input.template_id || null,
        budget: input.budget ?? 0,
        spend: 0,
        status: input.scheduled_at ? "scheduled" : "draft",
        scheduled_at: input.scheduled_at || null,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as CampaignRow;
  }
  const created: CampaignRow = {
    id: `cmp-${Date.now().toString(36)}`,
    org_id: orgId,
    name: input.name,
    channel: input.channel,
    dialer_mode: input.dialer_mode || null,
    segment_id: input.segment_id || null,
    template_id: input.template_id || null,
    status: input.scheduled_at ? "scheduled" : "draft",
    budget: input.budget ?? 0,
    spend: 0,
    targeting_json: {},
    scheduled_at: input.scheduled_at || null,
    created_at: new Date().toISOString(),
  };
  getDemoDb().campaigns.unshift(created);
  return created;
}

export async function listActiveWorkflows(
  orgId: string,
  module: WorkflowModule,
  triggerEvent: string,
  useAdmin = true
): Promise<WorkflowRow[]> {
  const postgres = await resolveClient(useAdmin);
  if (postgres) {
    const { data, error } = await postgres
      .from("workflows")
      .select("*")
      .eq("org_id", orgId)
      .eq("module", module)
      .eq("trigger_event", triggerEvent)
      .eq("is_active", true);
    if (error) throw new Error(error.message);
    return (data || []) as WorkflowRow[];
  }
  return getDemoDb().workflows.filter(
    (w) =>
      w.org_id === orgId &&
      w.module === module &&
      w.trigger_event === triggerEvent &&
      w.is_active
  );
}

export async function createWorkflowRule(
  orgId: string,
  input: {
    name: string;
    description?: string;
    module: WorkflowModule;
    trigger_event: string;
    conditions_json: WorkflowCondition[];
    actions_json: WorkflowAction[];
  }
): Promise<WorkflowRow> {
  const postgres = await resolveClient();
  if (postgres) {
    const { data, error } = await postgres
      .from("workflows")
      .insert({
        org_id: orgId,
        name: input.name,
        description: input.description || null,
        module: input.module,
        trigger_event: input.trigger_event,
        conditions_json: input.conditions_json,
        actions_json: input.actions_json,
        is_active: true,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as WorkflowRow;
  }
  const created: WorkflowRow = {
    id: `wf-${Date.now().toString(36)}`,
    org_id: orgId,
    name: input.name,
    description: input.description || null,
    module: input.module,
    trigger_event: input.trigger_event,
    conditions_json: input.conditions_json,
    actions_json: input.actions_json,
    flow_canvas_json: {},
    is_active: true,
    created_at: new Date().toISOString(),
  };
  getDemoDb().workflows.unshift(created);
  return created;
}
