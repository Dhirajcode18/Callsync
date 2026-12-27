export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "super_admin" | "manager" | "agent";
export type AgentStatus = "available" | "on_call" | "break" | "acw" | "offline";
export type RoutingStrategy = "parallel" | "sequential" | "round_robin";
export type StickyMode = "loosely_bind" | "strictly_bind" | "fully_bind";
export type DidRouteType = "user_group" | "ivr" | "voicemail" | "missed_call" | "webhook" | "ai_bot";
export type CallDirection = "inbound" | "outbound" | "predictive" | "progressive" | "obd";
export type CallStatus = "initiated" | "ringing" | "in-progress" | "completed" | "missed" | "failed" | "voicemail";
export type Sentiment = "positive" | "neutral" | "negative";
export type MessageChannel = "whatsapp" | "sms" | "email";
export type MessageDirection = "inbound" | "outbound";
export type MessageStatus = "queued" | "sent" | "delivered" | "read" | "failed" | "bounced";
export type TaskStatus = "open" | "completed" | "overdue";
export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "pending" | "closed";
export type CampaignChannel = "voice_dialer" | "voice_broadcast" | "whatsapp" | "sms" | "email" | "ads";
export type DialerMode = "predictive" | "progressive" | "preview";
export type CampaignStatus = "draft" | "scheduled" | "running" | "paused" | "completed";
export type AssetType = "media" | "landing_page" | "ad_creative";
export type WorkflowModule = "call" | "lead" | "chat";

export interface WorkflowCondition {
  field: string;
  op: "equals" | "not_equals" | "contains" | "in";
  value: string | string[];
}

export interface WorkflowAction {
  type:
    | "send_whatsapp"
    | "send_sms"
    | "send_email"
    | "create_task"
    | "create_ticket"
    | "assign_user"
    | "update_lead_stage";
  config?: Record<string, string | number | boolean>;
  template?: string;
  title?: string;
  due_minutes?: number;
  strategy?: string;
  stage_id?: string;
}

export interface OrganizationRow {
  id: string;
  name: string;
  slug: string;
  wallet_balance: number;
  settings: Record<string, Json>;
  created_at: string;
}

export interface UserRow {
  id: string;
  org_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: AgentStatus;
  break_reason: string | null;
  last_login_at: string | null;
  assigned_did: string | null;
  auto_answer: boolean;
  is_active: boolean;
  created_at: string;
}

export interface UserGroupRow {
  id: string;
  org_id: string;
  name: string;
  extension_number: string | null;
  routing_strategy: RoutingStrategy;
  sticky_mode: StickyMode;
  ring_timeout_sec: number;
  acw_timeout_sec: number;
  hold_music_url: string | null;
  created_at: string;
}

export interface SegmentRow {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  filter_rules: Record<string, Json>;
  created_at: string;
}

export interface ContactRow {
  id: string;
  org_id: string;
  segment_id: string | null;
  owner_id: string | null;
  full_name: string;
  phone: string;
  email: string | null;
  company: string | null;
  is_customer: boolean;
  tags: string[];
  custom_fields: Record<string, Json>;
  created_at: string;
}

export interface LeadStageRow {
  id: string;
  org_id: string;
  name: string;
  color: string;
  sort_order: number;
  is_closed_won: boolean;
}

export interface LeadRow {
  id: string;
  org_id: string;
  contact_id: string;
  stage_id: string | null;
  assigned_to: string | null;
  source: string;
  deal_value: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  org_id: string;
  name: string;
  sku: string | null;
  category: string | null;
  manufacturer: string | null;
  brand: string | null;
  price: number;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DidNumberRow {
  id: string;
  org_id: string;
  phone_number: string;
  country_code: string;
  route_type: DidRouteType;
  route_target_id: string | null;
  business_hours: Record<string, { open: string; close: string; enabled: boolean }>;
  holidays: Array<{ date: string; name: string }>;
  created_at: string;
}

export interface IvrFlowRow {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  nodes_json: Json[];
  edges_json: Json[];
  created_at: string;
}

export interface BlockedNumberRow {
  id: string;
  org_id: string;
  phone_number: string;
  reason: string | null;
  created_at: string;
}

export interface CallRow {
  id: string;
  org_id: string;
  contact_id: string | null;
  lead_id: string | null;
  agent_id: string | null;
  provider_call_sid: string | null;
  direction: CallDirection | null;
  from_number: string;
  to_number: string;
  status: CallStatus;
  duration_sec: number;
  recording_url: string | null;
  transcript: string | null;
  sentiment: Sentiment | null;
  ai_summary: string | null;
  disposition: string | null;
  notes: string | null;
  created_at: string;
}

export interface MessageTemplateRow {
  id: string;
  org_id: string;
  channel: MessageChannel;
  name: string;
  subject: string | null;
  body: string;
  dlt_or_meta_id: string | null;
  approval_status: string;
  created_at: string;
}

export interface MessageRow {
  id: string;
  org_id: string;
  contact_id: string;
  assigned_agent_id: string | null;
  channel: MessageChannel;
  direction: MessageDirection;
  provider_msg_id: string | null;
  content: string;
  media_url: string | null;
  status: MessageStatus;
  created_at: string;
}

export interface TaskRow {
  id: string;
  org_id: string;
  contact_id: string | null;
  lead_id: string | null;
  assigned_to: string | null;
  title: string;
  task_type: string;
  due_at: string;
  status: TaskStatus;
  completed_at: string | null;
  created_at: string;
}

export interface TicketRow {
  id: string;
  org_id: string;
  contact_id: string;
  assigned_to: string | null;
  subject: string;
  issue_type: string;
  priority: TicketPriority;
  status: TicketStatus;
  due_at: string | null;
  created_at: string;
}

export interface CampaignRow {
  id: string;
  org_id: string;
  name: string;
  channel: CampaignChannel;
  dialer_mode: DialerMode | null;
  segment_id: string | null;
  template_id: string | null;
  status: CampaignStatus;
  budget: number;
  spend: number;
  targeting_json: Record<string, Json>;
  scheduled_at: string | null;
  created_at: string;
}

export interface DigitalAssetRow {
  id: string;
  org_id: string;
  asset_type: AssetType;
  name: string;
  slug: string | null;
  file_url: string | null;
  page_schema_json: Record<string, Json> | null;
  created_at: string;
}

export interface WorkflowRow {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  module: WorkflowModule;
  trigger_event: string;
  conditions_json: WorkflowCondition[];
  actions_json: WorkflowAction[];
  flow_canvas_json: Record<string, Json>;
  is_active: boolean;
  created_at: string;
}

export interface ImportLogRow {
  id: string;
  org_id: string;
  uploaded_by: string | null;
  file_name: string;
  total_rows: number;
  success_rows: number;
  failed_rows: number;
  error_report_url: string | null;
  created_at: string;
}

export interface InboundLeadWebhookPayload {
  full_name: string;
  phone: string;
  email?: string | null;
  company?: string | null;
  source?: string;
  deal_value?: number;
  custom_fields?: Record<string, string>;
}

export interface Database {
  public: {
    Tables: {
      organizations: { Row: OrganizationRow; Insert: Partial<OrganizationRow> & { name: string; slug: string }; Update: Partial<OrganizationRow> };
      users: { Row: UserRow; Insert: Partial<UserRow> & { id: string; org_id: string; full_name: string; email: string; role: UserRole }; Update: Partial<UserRow> };
      user_groups: { Row: UserGroupRow; Insert: Partial<UserGroupRow> & { org_id: string; name: string }; Update: Partial<UserGroupRow> };
      segments: { Row: SegmentRow; Insert: Partial<SegmentRow> & { org_id: string; name: string }; Update: Partial<SegmentRow> };
      contacts: { Row: ContactRow; Insert: Partial<ContactRow> & { org_id: string; full_name: string; phone: string }; Update: Partial<ContactRow> };
      lead_stages: { Row: LeadStageRow; Insert: Partial<LeadStageRow> & { org_id: string; name: string }; Update: Partial<LeadStageRow> };
      leads: { Row: LeadRow; Insert: Partial<LeadRow> & { org_id: string; contact_id: string }; Update: Partial<LeadRow> };
      products: { Row: ProductRow; Insert: Partial<ProductRow> & { org_id: string; name: string }; Update: Partial<ProductRow> };
      did_numbers: { Row: DidNumberRow; Insert: Partial<DidNumberRow> & { org_id: string; phone_number: string; route_type: DidRouteType }; Update: Partial<DidNumberRow> };
      ivr_flows: { Row: IvrFlowRow; Insert: Partial<IvrFlowRow> & { org_id: string; name: string }; Update: Partial<IvrFlowRow> };
      blocked_numbers: { Row: BlockedNumberRow; Insert: Partial<BlockedNumberRow> & { org_id: string; phone_number: string }; Update: Partial<BlockedNumberRow> };
      calls: { Row: CallRow; Insert: Partial<CallRow> & { org_id: string; from_number: string; to_number: string }; Update: Partial<CallRow> };
      message_templates: { Row: MessageTemplateRow; Insert: Partial<MessageTemplateRow> & { org_id: string; channel: MessageChannel; name: string; body: string }; Update: Partial<MessageTemplateRow> };
      messages: { Row: MessageRow; Insert: Partial<MessageRow> & { org_id: string; contact_id: string; channel: MessageChannel; direction: MessageDirection; content: string }; Update: Partial<MessageRow> };
      tasks: { Row: TaskRow; Insert: Partial<TaskRow> & { org_id: string; title: string; due_at: string }; Update: Partial<TaskRow> };
      tickets: { Row: TicketRow; Insert: Partial<TicketRow> & { org_id: string; contact_id: string; subject: string }; Update: Partial<TicketRow> };
      campaigns: { Row: CampaignRow; Insert: Partial<CampaignRow> & { org_id: string; name: string; channel: CampaignChannel }; Update: Partial<CampaignRow> };
      digital_assets: { Row: DigitalAssetRow; Insert: Partial<DigitalAssetRow> & { org_id: string; asset_type: AssetType; name: string }; Update: Partial<DigitalAssetRow> };
      workflows: { Row: WorkflowRow; Insert: Partial<WorkflowRow> & { org_id: string; name: string; module: WorkflowModule; trigger_event: string }; Update: Partial<WorkflowRow> };
      import_logs: { Row: ImportLogRow; Insert: Partial<ImportLogRow> & { org_id: string; file_name: string }; Update: Partial<ImportLogRow> };
    };
  };
}
