import type { OnboardingChannels } from "@/lib/onboarding-channels";

export type AgentRole = "super_admin" | "manager" | "agent";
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
export type CampaignStatus = "draft" | "scheduled" | "running" | "paused" | "completed";
export type WorkflowModule = "call" | "lead" | "chat";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  wallet_balance: number;
  voice_enabled?: boolean;
  paid_chat_enabled?: boolean;
  settings: {
    date_format: string;
    duplicate_rule: "phone" | "email";
    onboarding_channels?: OnboardingChannels;
    onboarding_pending?: boolean;
  };
  created_at: string;
}

export interface AgentUser {
  id: string;
  org_id: string;
  full_name: string;
  username?: string;
  email: string;
  phone?: string;
  role: AgentRole;
  status: AgentStatus;
  break_reason?: string | null;
  last_login_at: string;
  assigned_did?: string;
  auto_answer: boolean;
  vpa_auto_answer?: boolean;
  vpa_supported?: boolean;
  hybrid_vpn_mobile?: boolean;
  is_active: boolean;
  deleted_at?: string | null;
}

export interface UserGroup {
  id: string;
  org_id: string;
  name: string;
  extension_number: string;
  routing_strategy: RoutingStrategy;
  sticky_mode: StickyMode;
  ring_timeout_sec: number;
  acw_timeout_sec: number;
  wrap_around_sec?: number;
  max_queue_length?: number;
  queue_number_sound?: boolean;
  call_waiting_sound?: boolean;
  estimated_hold_time_announce?: boolean;
  feedback_ivr_enabled?: boolean;
  hold_music_name?: string;
  member_ids: string[];
}

export interface Segment {
  id: string;
  org_id: string;
  name: string;
  description: string;
  filter_rules: Record<string, unknown>;
  created_at: string;
}

export interface Contact {
  id: string;
  org_id: string;
  segment_id?: string | null;
  owner_id?: string | null;
  full_name: string;
  phone: string;
  email?: string | null;
  company?: string | null;
  is_customer: boolean;
  tags: string[];
  custom_fields: Record<string, string>;
  created_at: string;
}

export interface LeadStage {
  id: string;
  org_id: string;
  name: string;
  color: string;
  sort_order: number;
  is_closed_won: boolean;
  status_type?: "open" | "won" | "lost";
  assigned_group_ids?: string[];
  tags?: string[];
}

export interface Lead {
  id: string;
  org_id: string;
  contact_id: string;
  stage_id: string;
  assigned_to?: string | null;
  source: string;
  deal_value: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  org_id: string;
  name: string;
  sku: string;
  category: string;
  manufacturer: string;
  brand: string;
  price: number;
  description: string;
  features?: string[];
  loyalty_points?: number;
  is_active: boolean;
}

export interface DidNumber {
  id: string;
  org_id: string;
  phone_number: string;
  country_code: string;
  route_type: DidRouteType;
  route_target_id?: string | null;
  assigned_at?: string;
  business_hours: Record<string, { open: string; close: string; enabled: boolean }>;
  holidays: { date: string; name: string }[];
}

export interface IvrFlow {
  id: string;
  org_id: string;
  name: string;
  description: string;
  nodes_json: Array<Record<string, unknown>>;
  edges_json: Array<Record<string, unknown>>;
  created_at: string;
}

export interface BlockedNumber {
  id: string;
  org_id: string;
  phone_number: string;
  reason: string;
  created_at: string;
}

export interface CallLog {
  id: string;
  org_id: string;
  contact_id?: string | null;
  lead_id?: string | null;
  agent_id?: string | null;
  provider_call_sid: string;
  direction: CallDirection;
  from_number: string;
  to_number: string;
  status: CallStatus;
  duration_sec: number;
  recording_url?: string | null;
  transcript?: string | null;
  sentiment?: Sentiment | null;
  ai_summary?: string | null;
  disposition?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface MessageTemplate {
  id: string;
  org_id: string;
  channel: MessageChannel;
  name: string;
  subject?: string | null;
  body: string;
  dlt_or_meta_id?: string | null;
  approval_status: "approved" | "pending" | "rejected";
  created_at: string;
}

export interface MessageItem {
  id: string;
  org_id: string;
  contact_id: string;
  assigned_agent_id?: string | null;
  channel: MessageChannel;
  direction: MessageDirection;
  provider_msg_id?: string | null;
  content: string;
  media_url?: string | null;
  status: MessageStatus;
  created_at: string;
}

export interface TaskItem {
  id: string;
  org_id: string;
  contact_id?: string | null;
  lead_id?: string | null;
  assigned_to?: string | null;
  title: string;
  task_type: string;
  due_at: string;
  status: TaskStatus;
  completed_at?: string | null;
  created_at: string;
}

export interface TicketItem {
  id: string;
  org_id: string;
  contact_id: string;
  assigned_to?: string | null;
  subject: string;
  issue_type: string;
  priority: TicketPriority;
  status: TicketStatus;
  due_at: string;
  created_at: string;
}

export interface CampaignItem {
  id: string;
  org_id: string;
  name: string;
  channel: CampaignChannel;
  dialer_mode?: "predictive" | "progressive" | "preview" | null;
  segment_id?: string | null;
  template_id?: string | null;
  status: CampaignStatus;
  budget: number;
  spend: number;
  targeting_json: Record<string, unknown>;
  scheduled_at?: string | null;
  created_at: string;
}

export interface DigitalAsset {
  id: string;
  org_id: string;
  asset_type: "media" | "landing_page" | "ad_creative";
  name: string;
  slug?: string;
  file_url?: string;
  page_schema_json?: {
    headline?: string;
    subheadline?: string;
    ctaText?: string;
    accentColor?: string;
    fields?: string[];
    submissions?: number;
    platform?: string;
    scheduledFor?: string;
    caption?: string;
  };
  created_at: string;
}

export interface WorkflowRule {
  id: string;
  org_id: string;
  name: string;
  description: string;
  module: WorkflowModule;
  trigger_event: string;
  conditions_json: Array<{ field: string; op: string; value: string }>;
  actions_json: Array<{ type: string; config: Record<string, string> }>;
  flow_canvas_json?: {
    nodes: Array<Record<string, unknown>>;
    edges: Array<Record<string, unknown>>;
  };
  is_active: boolean;
  runs_count?: number;
  created_at: string;
}

export interface ImportLog {
  id: string;
  org_id: string;
  uploaded_by: string;
  file_name: string;
  total_rows: number;
  success_rows: number;
  failed_rows: number;
  error_details?: string[];
  created_at: string;
}

export interface TimelineNote {
  id: string;
  org_id: string;
  contact_id: string;
  author_id: string;
  kind: "note" | "payment_link" | "quote";
  content: string;
  meta?: Record<string, string>;
  created_at: string;
}

export interface ProductCategoryItem {
  id: string;
  org_id: string;
  name: string;
  description: string;
}

export interface ManufacturerItem {
  id: string;
  org_id: string;
  name: string;
  contact_email: string;
  country: string;
  website: string;
}

export interface BrandItem {
  id: string;
  org_id: string;
  name: string;
  loyalty_score: number;
  lead_count: number;
}

export interface QuotationTemplateItem {
  id: string;
  org_id: string;
  name: string;
  header_text: string;
  footer_text: string;
  accent_color: string;
  is_default: boolean;
}

export interface VoiceGreetingItem {
  id: string;
  org_id: string;
  name: string;
  category: "welcome" | "hold_music" | "queue_prompt" | "feedback_ivr" | "voicemail";
  duration_sec: number;
  script_text: string;
  file_name?: string;
  created_at?: string;
}

export interface SmsSenderIdItem {
  id: string;
  org_id: string;
  sender_id: string;
  entity_id: string;
  route: string;
  approval_status: "approved" | "pending" | "rejected";
}

export interface SmtpAccountItem {
  id: string;
  org_id: string;
  email: string;
  host: string;
  port: number;
  verified: boolean;
  dkim_status: string;
  spf_status: string;
}

export type MasterListType =
  | "tags"
  | "call_dispositions"
  | "break_hold_reasons"
  | "issue_types"
  | "customer_statuses"
  | "task_types"
  | "quotation_statuses";

export interface MasterListItem {
  id: string;
  org_id: string;
  list_type: MasterListType;
  label: string;
  color: string;
  is_active: boolean;
}

export interface GoogleMeetLogItem {
  id: string;
  org_id: string;
  contact_id: string;
  agent_id: string;
  meeting_title: string;
  meet_url: string;
  duration_min: number;
  attendance_status: "scheduled" | "completed" | "no_show";
  scheduled_at: string;
}

export type DuplicateLeadRule = "block" | "merge" | "allow_with_flag";

export interface CrmAdminSettings {
  date_format: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
  call_history_retention_days: number;
  mask_customer_phone: boolean;
  direct_whatsapp_app: boolean;
  duplicate_lead_rule: DuplicateLeadRule;
  default_lead_stage_id: string;
  auto_lead_history_logging: boolean;
  smart_hot_lead_routing: boolean;
  bulk_action_batch_size: number;
  default_acw_sec: number;
  queue_auto_distribution: boolean;
  user_connect_mode: "webrtc" | "hybrid_vpn" | "click_to_call";
  hybrid_vpn_mobile_calling: boolean;
  vpa_auto_answer_global: boolean;
  feedback_ivr_global: boolean;
  queue_show_system: boolean;
}

export interface LeadSourceItem {
  id: string;
  org_id: string;
  name: string;
  channel_type: string;
  roi_target: number;
  followup_rule: string;
  is_active: boolean;
}

export interface DepartmentHoursConfig {
  department: "sales" | "support";
  out_of_hours_action: "voicemail" | "ivr" | "sms_auto_reply";
  days: Record<string, { open: string; close: string; enabled: boolean }>;
}

export interface OrgHolidayItem {
  id: string;
  org_id: string;
  date: string;
  name: string;
  routing_message: string;
}

export interface AiBotConfig {
  id: string;
  bot_type: "chat_bot" | "voice_bot";
  name: string;
  persona: string;
  welcome_prompt: string;
  handoff_threshold: number;
  is_active: boolean;
}
