import type {
  AgentUser,
  BlockedNumber,
  CallLog,
  CampaignItem,
  Contact,
  DidNumber,
  DigitalAsset,
  ImportLog,
  IvrFlow,
  Lead,
  LeadStage,
  MessageItem,
  MessageTemplate,
  Organization,
  Product,
  Segment,
  TaskItem,
  TicketItem,
  TimelineNote,
  UserGroup,
  WorkflowRule,
  ProductCategoryItem,
  ManufacturerItem,
  BrandItem,
  QuotationTemplateItem,
  VoiceGreetingItem,
  SmsSenderIdItem,
  SmtpAccountItem,
  MasterListItem,
  GoogleMeetLogItem,
  CrmAdminSettings,
  LeadSourceItem,
  DepartmentHoursConfig,
  OrgHolidayItem,
  AiBotConfig,
} from "@/types/revos";

export const DEMO_ORG: Organization = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Acme Revenue Corp",
  slug: "acme-revos",
  wallet_balance: 48500,
  settings: {
    date_format: "DD/MM/YYYY",
    duplicate_rule: "phone",
  },
  created_at: "2026-10-01T08:00:00.000Z",
};

export const DEMO_AGENTS: AgentUser[] = [
  {
    id: "22222222-2222-2222-2222-222222222201",
    org_id: DEMO_ORG.id,
    full_name: "Arjun Kapoor",
    username: "arjun.kapoor",
    email: "arjun.admin@acmerevos.io",
    phone: "+919810011001",
    role: "super_admin",
    status: "available",
    break_reason: null,
    last_login_at: "2026-12-06T03:30:00.000Z",
    assigned_did: "+918045681000",
    auto_answer: true,
    vpa_auto_answer: true,
    vpa_supported: true,
    hybrid_vpn_mobile: true,
    is_active: true,
    deleted_at: null,
  },
  {
    id: "22222222-2222-2222-2222-222222222202",
    org_id: DEMO_ORG.id,
    full_name: "Meera Krishnan",
    username: "meera.krishnan",
    email: "meera.mgr@acmerevos.io",
    phone: "+919810011002",
    role: "manager",
    status: "available",
    break_reason: null,
    last_login_at: "2026-12-06T04:10:00.000Z",
    assigned_did: "+918045681001",
    auto_answer: false,
    vpa_auto_answer: false,
    vpa_supported: true,
    hybrid_vpn_mobile: true,
    is_active: true,
    deleted_at: null,
  },
  {
    id: "22222222-2222-2222-2222-222222222203",
    org_id: DEMO_ORG.id,
    full_name: "Rohan Das",
    username: "rohan.das",
    email: "rohan.agent@acmerevos.io",
    phone: "+919810011003",
    role: "agent",
    status: "on_call",
    break_reason: null,
    last_login_at: "2026-12-06T03:00:00.000Z",
    assigned_did: "+918045681002",
    auto_answer: true,
    vpa_auto_answer: true,
    vpa_supported: true,
    hybrid_vpn_mobile: false,
    is_active: true,
    deleted_at: null,
  },
  {
    id: "22222222-2222-2222-2222-222222222204",
    org_id: DEMO_ORG.id,
    full_name: "Sana Sheikh",
    username: "sana.sheikh",
    email: "sana.agent@acmerevos.io",
    phone: "+919810011004",
    role: "agent",
    status: "break",
    break_reason: "Lunch Break",
    last_login_at: "2026-12-06T02:45:00.000Z",
    assigned_did: "+918045681003",
    auto_answer: false,
    vpa_auto_answer: false,
    vpa_supported: true,
    hybrid_vpn_mobile: false,
    is_active: true,
    deleted_at: null,
  },
  {
    id: "22222222-2222-2222-2222-222222222205",
    org_id: DEMO_ORG.id,
    full_name: "Devansh Joshi",
    username: "devansh.joshi",
    email: "dev.agent@acmerevos.io",
    phone: "+919810011005",
    role: "agent",
    status: "acw",
    break_reason: null,
    last_login_at: "2026-12-06T05:15:00.000Z",
    assigned_did: "+918045681004",
    auto_answer: true,
    vpa_auto_answer: true,
    vpa_supported: true,
    hybrid_vpn_mobile: true,
    is_active: true,
    deleted_at: null,
  },
];

export const DEMO_USER_GROUPS: UserGroup[] = [
  {
    id: "33333333-3333-3333-3333-333333333301",
    org_id: DEMO_ORG.id,
    name: "Enterprise Sales Queue",
    extension_number: "101",
    routing_strategy: "round_robin",
    sticky_mode: "strictly_bind",
    ring_timeout_sec: 25,
    acw_timeout_sec: 30,
    wrap_around_sec: 15,
    max_queue_length: 25,
    queue_number_sound: true,
    call_waiting_sound: true,
    estimated_hold_time_announce: true,
    feedback_ivr_enabled: true,
    member_ids: [DEMO_AGENTS[1].id, DEMO_AGENTS[2].id, DEMO_AGENTS[3].id],
  },
  {
    id: "33333333-3333-3333-3333-333333333302",
    org_id: DEMO_ORG.id,
    name: "Customer Support Desk",
    extension_number: "102",
    routing_strategy: "parallel",
    sticky_mode: "loosely_bind",
    ring_timeout_sec: 20,
    acw_timeout_sec: 45,
    wrap_around_sec: 20,
    max_queue_length: 40,
    queue_number_sound: true,
    call_waiting_sound: true,
    estimated_hold_time_announce: true,
    feedback_ivr_enabled: true,
    member_ids: [DEMO_AGENTS[4].id, DEMO_AGENTS[2].id],
  },
];

export const DEMO_SEGMENTS: Segment[] = [
  {
    id: "44444444-4444-4444-4444-444444444401",
    org_id: DEMO_ORG.id,
    name: "Enterprise Inbound",
    description: "High-intent enterprise demo requests with deal value >= ₹50,000",
    filter_rules: { deal_value_gte: 50000, tag: "priority" },
    created_at: "2026-11-10T09:00:00.000Z",
  },
  {
    id: "44444444-4444-4444-4444-444444444402",
    org_id: DEMO_ORG.id,
    name: "SMB Paid Ads",
    description: "Prospects captured via Meta Lead Ads and Justdial",
    filter_rules: { source: ["meta_ads", "justdial"] },
    created_at: "2026-11-14T11:30:00.000Z",
  },
  {
    id: "44444444-4444-4444-4444-444444444403",
    org_id: DEMO_ORG.id,
    name: "VIP Renewals",
    description: "Active customers scheduled for annual contract expansion",
    filter_rules: { is_customer: true },
    created_at: "2026-11-20T14:15:00.000Z",
  },
];

export const DEMO_STAGES: LeadStage[] = [
  { id: "55555555-5555-5555-5555-555555555501", org_id: DEMO_ORG.id, name: "Hot", color: "#EF4444", sort_order: 1, is_closed_won: false, status_type: "open", assigned_group_ids: ["33333333-3333-3333-3333-333333333301"], tags: ["priority", "fast-track"] },
  { id: "55555555-5555-5555-5555-555555555502", org_id: DEMO_ORG.id, name: "Warm", color: "#F59E0B", sort_order: 2, is_closed_won: false, status_type: "open", assigned_group_ids: ["33333333-3333-3333-3333-333333333301"], tags: ["nurture"] },
  { id: "55555555-5555-5555-5555-555555555503", org_id: DEMO_ORG.id, name: "Auto", color: "#8B5CF6", sort_order: 3, is_closed_won: false, status_type: "open", assigned_group_ids: ["33333333-3333-3333-3333-333333333301"], tags: ["webhook"] },
  { id: "55555555-5555-5555-5555-555555555504", org_id: DEMO_ORG.id, name: "Sign-up", color: "#06B6D4", sort_order: 4, is_closed_won: false, status_type: "open", assigned_group_ids: ["33333333-3333-3333-3333-333333333302"], tags: ["trial"] },
  { id: "55555555-5555-5555-5555-555555555505", org_id: DEMO_ORG.id, name: "Demo", color: "#3B82F6", sort_order: 5, is_closed_won: false, status_type: "open", assigned_group_ids: ["33333333-3333-3333-3333-333333333301"], tags: ["enterprise"] },
  { id: "55555555-5555-5555-5555-555555555506", org_id: DEMO_ORG.id, name: "Closed", color: "#10B981", sort_order: 6, is_closed_won: true, status_type: "won", assigned_group_ids: ["33333333-3333-3333-3333-333333333301"], tags: ["revenue"] },
];

const NAMES = [
  "Aarav Sharma", "Priya Nair", "Rohan Mehta", "Ananya Verma", "Vikram Patel",
  "Sneha Iyer", "Kabir Malhotra", "Ishita Joshi", "Arjun Reddy", "Meera Kapoor",
  "Siddharth Rao", "Kavya Desai", "Aditya Kulkarni", "Neha Bansal", "Rahul Khanna",
  "Pooja Saxena", "Karan Tiwari", "Divya Menon", "Nikhil Agarwal", "Ritu Chatterjee",
  "Harsh Vardhan", "Tanvi Gokhale", "Manish Gupta", "Shreya Sinha", "Varun Bhatt",
];

const COMPANIES = [
  "Apex FinTech", "Nova Retail", "CloudScale India", "Zenith Logistics", "Vanguard Health",
  "Pulse EdTech", "Orion Manufacturing", "Vertex Realty", "Metro Diagnostics", "Kinetix SaaS",
  "BrightPath Solar", "Aether Mobility", "Summit Hospitality", "Lumina Bio", "Crest Pharma",
  "Helios Energy", "Stratos Aviation", "Cobalt Commerce", "Nimbus Cloud", "Polaris Analytics",
  "Trident Infra", "Solstice Media", "Velox Express", "Quantum Robotics", "Indigo Foods",
];

const SOURCES = ["meta_ads", "website", "indiamart", "justdial", "shopify", "whatsapp", "csv"];

export const DEMO_CONTACTS: Contact[] = NAMES.map((name, idx) => {
  const num = idx + 1;
  const pad = String(num).padStart(12, "0");
  return {
    id: `88888888-8888-8888-8888-${pad}`,
    org_id: DEMO_ORG.id,
    segment_id: DEMO_SEGMENTS[idx % 3].id,
    owner_id: DEMO_AGENTS[idx % DEMO_AGENTS.length].id,
    full_name: name,
    phone: `+9198200${String(10001 + idx)}`,
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
    company: COMPANIES[idx],
    is_customer: num % 6 === 0,
    tags: num <= 8 ? ["priority", "enterprise"] : ["inbound", "q4-pipeline"],
    custom_fields: {
      city: ["Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune"][idx % 5],
      seats: String(15 + idx * 3),
    },
    created_at: `2026-12-${String(Math.max(1, 6 - Math.floor(idx / 5))).padStart(2, "0")}T09:${String(10 + idx).padStart(2, "0")}:00.000Z`,
  };
});

export const DEMO_LEADS: Lead[] = DEMO_CONTACTS.map((c, idx) => {
  const stage = DEMO_STAGES[idx % DEMO_STAGES.length];
  return {
    id: `99999999-9999-9999-9999-${String(idx + 1).padStart(12, "0")}`,
    org_id: DEMO_ORG.id,
    contact_id: c.id,
    stage_id: stage.id,
    assigned_to: DEMO_AGENTS[idx % DEMO_AGENTS.length].id,
    source: SOURCES[idx % SOURCES.length],
    deal_value: 25000 + (idx + 1) * 7500,
    status: stage.is_closed_won ? "won" : "open",
    created_at: c.created_at,
    updated_at: "2026-12-06T06:00:00.000Z",
  };
});

export const DEMO_PRODUCTS: Product[] = [
  {
    id: "aaaa1111-1111-1111-1111-111111111101",
    org_id: DEMO_ORG.id,
    name: "CallSync Enterprise Suite (Annual)",
    sku: "REV-ENT-01",
    category: "Software",
    manufacturer: "Acme Cloud",
    brand: "CallSync",
    price: 120000,
    description: "Full CRM + Cloud Telephony + AI Intelligence for 25 seats",
    is_active: true,
  },
  {
    id: "aaaa1111-1111-1111-1111-111111111102",
    org_id: DEMO_ORG.id,
    name: "WhatsApp Cloud Automation Pack",
    sku: "REV-WA-02",
    category: "Services",
    manufacturer: "Acme Cloud",
    brand: "CallSync",
    price: 24000,
    description: "Official Meta Cloud API template & bot workflows",
    is_active: true,
  },
  {
    id: "aaaa1111-1111-1111-1111-111111111103",
    org_id: DEMO_ORG.id,
    name: "SIP Desk Phone Pro X2",
    sku: "HW-SIP-200",
    category: "Hardware",
    manufacturer: "PolyCom",
    brand: "Poly",
    price: 9500,
    description: "HD Voice PoE IP desk phone pre-provisioned for CallSync",
    is_active: true,
  },
  {
    id: "aaaa1111-1111-1111-1111-111111111104",
    org_id: DEMO_ORG.id,
    name: "Dedicated Onboarding & IVR Setup",
    sku: "SRV-ONB-01",
    category: "Consulting",
    manufacturer: "Acme ProServ",
    brand: "CallSync",
    price: 35000,
    description: "Custom IVR tree, CRM migration, and agent training",
    is_active: true,
  },
];

export const DEMO_CALLS: CallLog[] = DEMO_CONTACTS.slice(0, 12).map((c, idx) => ({
  id: `cccc1111-1111-1111-1111-${String(idx + 1).padStart(12, "0")}`,
  org_id: DEMO_ORG.id,
  contact_id: c.id,
  lead_id: DEMO_LEADS[idx].id,
  agent_id: DEMO_AGENTS[idx % DEMO_AGENTS.length].id,
  provider_call_sid: `CA_DEMO_${String(idx + 1).padStart(4, "0")}`,
  direction: (["inbound", "outbound", "predictive", "progressive", "obd"] as const)[idx % 5],
  from_number: idx % 2 === 0 ? c.phone : "+918045681000",
  to_number: idx % 2 === 0 ? "+918045681000" : c.phone,
  status: idx === 10 ? "missed" : idx === 3 ? "in-progress" : "completed",
  duration_sec: idx === 10 ? 0 : 85 + idx * 24,
  recording_url: idx === 10 ? null : `/demo-recording-${idx + 1}`,
  transcript:
    idx === 10
      ? null
      : `Agent: Hello ${c.full_name}, calling from Acme Revenue Corp regarding your ${c.company} inquiry.\nCustomer: Hi! We currently have ${c.custom_fields.seats} sales reps and need predictive dialing plus WhatsApp automation.\nAgent: Great, I can schedule a tailored demo and send a quote right after this call.`,
  sentiment: idx % 4 === 0 ? "neutral" : idx === 6 ? "negative" : "positive",
  ai_summary:
    idx === 10
      ? "Inbound call missed while queue was at capacity. Automated WhatsApp callback triggered."
      : `Prospect at ${c.company} confirmed ${c.custom_fields.seats}-seat requirement and requested pricing + WhatsApp integration walkthrough.`,
  disposition: idx === 10 ? "No Answer" : idx % 2 === 0 ? "Interested - Demo Scheduled" : "Proposal Sent",
  notes: idx === 10 ? "Trigger callback task" : "Follow up with formal PDF quote",
  created_at: `2026-12-06T0${Math.min(9, 1 + Math.floor(idx / 2))}:${String((idx * 7) % 60).padStart(2, "0")}:00.000Z`,
}));

export const DEMO_TEMPLATES: MessageTemplate[] = [
  {
    id: "77777777-7777-7777-7777-777777777701",
    org_id: DEMO_ORG.id,
    channel: "whatsapp",
    name: "demo_confirmation_v2",
    subject: null,
    body: "Hi {{1}}, your CallSync live demo is confirmed for {{2}}. Join link: {{3}}",
    dlt_or_meta_id: "meta_tpl_99412",
    approval_status: "approved",
    created_at: "2026-11-01T10:00:00.000Z",
  },
  {
    id: "77777777-7777-7777-7777-777777777702",
    org_id: DEMO_ORG.id,
    channel: "whatsapp",
    name: "missed_call_callback",
    subject: null,
    body: "Hello {{1}}, we missed your call at Acme CallSync! Reply 1 for Sales or 2 for Support and an advisor will reach right back.",
    dlt_or_meta_id: "meta_tpl_99419",
    approval_status: "approved",
    created_at: "2026-11-05T10:00:00.000Z",
  },
  {
    id: "77777777-7777-7777-7777-777777777703",
    org_id: DEMO_ORG.id,
    channel: "sms",
    name: "OTP & Callback Alert",
    subject: null,
    body: "Dear {{1}}, our specialist tried reaching you. Call back on +918045681000.",
    dlt_or_meta_id: "DLT_1107168901",
    approval_status: "approved",
    created_at: "2026-11-08T10:00:00.000Z",
  },
  {
    id: "77777777-7777-7777-7777-777777777704",
    org_id: DEMO_ORG.id,
    channel: "email",
    name: "Enterprise Proposal Follow-up",
    subject: "Your Custom CallSync Proposal & ROI Breakdown",
    body: "Hello {{name}}, attached is your tailored quotation for {{company}}.",
    dlt_or_meta_id: "smtp_verified_01",
    approval_status: "approved",
    created_at: "2026-11-12T10:00:00.000Z",
  },
];

export const DEMO_MESSAGES: MessageItem[] = DEMO_CONTACTS.slice(0, 8).flatMap((c, idx) => [
  {
    id: `mmmm1111-1111-1111-1111-${String(idx * 2 + 1).padStart(12, "0")}`,
    org_id: DEMO_ORG.id,
    contact_id: c.id,
    assigned_agent_id: DEMO_AGENTS[idx % DEMO_AGENTS.length].id,
    channel: "whatsapp",
    direction: "inbound",
    provider_msg_id: `wamid.in.${idx + 1}`,
    content: `Hi team, this is ${c.full_name} from ${c.company}. Could you share CallSync pricing for ${c.custom_fields.seats} seats?`,
    media_url: null,
    status: "read",
    created_at: `2026-12-06T04:${String(10 + idx * 3).padStart(2, "0")}:00.000Z`,
  },
  {
    id: `mmmm1111-1111-1111-1111-${String(idx * 2 + 2).padStart(12, "0")}`,
    org_id: DEMO_ORG.id,
    contact_id: c.id,
    assigned_agent_id: DEMO_AGENTS[idx % DEMO_AGENTS.length].id,
    channel: "whatsapp",
    direction: "outbound",
    provider_msg_id: `wamid.out.${idx + 1}`,
    content: `Hi ${c.full_name}! Sharing our Enterprise brochure now. Would 4 PM today work for a quick 15-min walkthrough?`,
    media_url: null,
    status: "delivered",
    created_at: `2026-12-06T04:${String(12 + idx * 3).padStart(2, "0")}:00.000Z`,
  },
]);

export const DEMO_TASKS: TaskItem[] = DEMO_CONTACTS.slice(0, 10).map((c, idx) => ({
  id: `tttt1111-1111-1111-1111-${String(idx + 1).padStart(12, "0")}`,
  org_id: DEMO_ORG.id,
  contact_id: c.id,
  lead_id: DEMO_LEADS[idx].id,
  assigned_to: DEMO_AGENTS[idx % DEMO_AGENTS.length].id,
  title: `${idx % 2 === 0 ? "Follow-up call" : "Product demo"} with ${c.full_name} (${c.company})`,
  task_type: idx % 2 === 0 ? "follow_up" : "demo",
  due_at:
    idx < 3
      ? "2026-12-05T14:00:00.000Z"
      : idx < 7
        ? "2026-12-06T16:30:00.000Z"
        : "2026-12-04T11:00:00.000Z",
  status: idx < 3 ? "overdue" : idx < 7 ? "open" : "completed",
  completed_at: idx >= 7 ? "2026-12-04T11:30:00.000Z" : null,
  created_at: "2026-12-04T09:00:00.000Z",
}));

export const DEMO_TICKETS: TicketItem[] = [
  {
    id: "kkkk1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    contact_id: DEMO_CONTACTS[0].id,
    assigned_to: DEMO_AGENTS[4].id,
    subject: "SIP Trunk Audio Latency on Extension 104",
    issue_type: "telephony",
    priority: "urgent",
    status: "open",
    due_at: "2026-12-06T12:00:00.000Z",
    created_at: "2026-12-06T06:00:00.000Z",
  },
  {
    id: "kkkk1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    contact_id: DEMO_CONTACTS[1].id,
    assigned_to: DEMO_AGENTS[2].id,
    subject: "WhatsApp Template Approval Pending Review",
    issue_type: "messaging",
    priority: "high",
    status: "pending",
    due_at: "2026-12-06T18:00:00.000Z",
    created_at: "2026-12-06T04:00:00.000Z",
  },
  {
    id: "kkkk1111-1111-1111-1111-000000000003",
    org_id: DEMO_ORG.id,
    contact_id: DEMO_CONTACTS[2].id,
    assigned_to: DEMO_AGENTS[4].id,
    subject: "Invoice GSTIN Update Request",
    issue_type: "billing",
    priority: "medium",
    status: "closed",
    due_at: "2026-12-05T15:00:00.000Z",
    created_at: "2026-12-05T09:00:00.000Z",
  },
  {
    id: "kkkk1111-1111-1111-1111-000000000004",
    org_id: DEMO_ORG.id,
    contact_id: DEMO_CONTACTS[5].id,
    assigned_to: DEMO_AGENTS[1].id,
    subject: "IndiaMART Webhook Mapping for Custom City Field",
    issue_type: "integrations",
    priority: "low",
    status: "open",
    due_at: "2026-12-07T10:00:00.000Z",
    created_at: "2026-12-06T07:10:00.000Z",
  },
];

export const DEMO_IVR_FLOWS: IvrFlow[] = [
  {
    id: "66666666-6666-6666-6666-666666666601",
    org_id: DEMO_ORG.id,
    name: "Main Inbound Reception IVR",
    description: "Routes callers to Sales (1), Support (2), or Gemini AI Voice Bot (9)",
    nodes_json: [
      { id: "n1", type: "default", position: { x: 250, y: 30 }, data: { label: "Inbound Call Trigger (+918045681000)" } },
      { id: "n2", type: "default", position: { x: 250, y: 130 }, data: { label: "Greeting + Gather DTMF (Press 1 Sales, 2 Support, 9 AI)" } },
      { id: "n3", type: "default", position: { x: 40, y: 260 }, data: { label: "Key 1 -> Enterprise Sales Queue (Round Robin)" } },
      { id: "n4", type: "default", position: { x: 280, y: 260 }, data: { label: "Key 2 -> Customer Support Desk (Parallel)" } },
      { id: "n5", type: "default", position: { x: 520, y: 260 }, data: { label: "Key 9 -> Gemini AI Voice Concierge" } },
    ],
    edges_json: [
      { id: "e1-2", source: "n1", target: "n2", animated: true },
      { id: "e2-3", source: "n2", target: "n3", label: "DTMF 1" },
      { id: "e2-4", source: "n2", target: "n4", label: "DTMF 2" },
      { id: "e2-5", source: "n2", target: "n5", label: "DTMF 9" },
    ],
    created_at: "2026-11-01T08:00:00.000Z",
  },
];

const DEFAULT_HOURS = {
  Mon: { open: "09:00", close: "19:00", enabled: true },
  Tue: { open: "09:00", close: "19:00", enabled: true },
  Wed: { open: "09:00", close: "19:00", enabled: true },
  Thu: { open: "09:00", close: "19:00", enabled: true },
  Fri: { open: "09:00", close: "19:00", enabled: true },
  Sat: { open: "10:00", close: "16:00", enabled: true },
  Sun: { open: "10:00", close: "14:00", enabled: false },
};

export const DEMO_DIDS: DidNumber[] = [
  {
    id: "dddd1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    phone_number: "+918045681000",
    country_code: "+91",
    route_type: "ivr",
    route_target_id: DEMO_IVR_FLOWS[0].id,
    business_hours: DEFAULT_HOURS,
    holidays: [
      { date: "2026-12-25", name: "Christmas Day" },
      { date: "2027-01-26", name: "Republic Day" },
    ],
  },
  {
    id: "dddd1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    phone_number: "+918045681001",
    country_code: "+91",
    route_type: "user_group",
    route_target_id: DEMO_USER_GROUPS[0].id,
    business_hours: DEFAULT_HOURS,
    holidays: [],
  },
  {
    id: "dddd1111-1111-1111-1111-000000000003",
    org_id: DEMO_ORG.id,
    phone_number: "+918045681002",
    country_code: "+91",
    route_type: "ai_bot",
    route_target_id: null,
    business_hours: DEFAULT_HOURS,
    holidays: [],
  },
];

export const DEMO_BLOCKED: BlockedNumber[] = [
  {
    id: "bbbb1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    phone_number: "+919999900001",
    reason: "Automated spam telemarketer",
    created_at: "2026-11-28T10:00:00.000Z",
  },
  {
    id: "bbbb1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    phone_number: "+919999900002",
    reason: "Repeated abusive calls",
    created_at: "2026-12-01T14:30:00.000Z",
  },
];

export const DEMO_CAMPAIGNS: CampaignItem[] = [
  {
    id: "pppp1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    name: "Q4 Enterprise Outbound Power Dialer",
    channel: "voice_dialer",
    dialer_mode: "predictive",
    segment_id: DEMO_SEGMENTS[0].id,
    template_id: null,
    status: "running",
    budget: 50000,
    spend: 18400,
    targeting_json: { max_concurrent_calls: 15, retry_attempts: 3 },
    scheduled_at: "2026-12-06T09:00:00.000Z",
    created_at: "2026-12-01T08:00:00.000Z",
  },
  {
    id: "pppp1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    name: "WhatsApp Demo Reminder Blast",
    channel: "whatsapp",
    dialer_mode: null,
    segment_id: DEMO_SEGMENTS[1].id,
    template_id: DEMO_TEMPLATES[0].id,
    status: "completed",
    budget: 12000,
    spend: 9850,
    targeting_json: { sent: 420, delivered: 412, read: 368 },
    scheduled_at: "2026-12-04T10:00:00.000Z",
    created_at: "2026-12-02T08:00:00.000Z",
  },
  {
    id: "pppp1111-1111-1111-1111-000000000003",
    org_id: DEMO_ORG.id,
    name: "Meta Lead Ads — SaaS CXOs",
    channel: "ads",
    dialer_mode: null,
    segment_id: DEMO_SEGMENTS[0].id,
    template_id: null,
    status: "running",
    budget: 150000,
    spend: 64200,
    targeting_json: { impressions: 142000, clicks: 4890, conversions: 192 },
    scheduled_at: "2026-12-01T00:00:00.000Z",
    created_at: "2026-11-29T08:00:00.000Z",
  },
];

export const DEMO_ASSETS: DigitalAsset[] = [
  {
    id: "ssss1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    asset_type: "landing_page",
    name: "Enterprise Cloud Telephony Demo",
    slug: "enterprise-demo",
    page_schema_json: {
      headline: "Unify CRM, Cloud Telephony & AI WhatsApp in One Workspace",
      subheadline: "Book a 15-minute live walkthrough of CallSync and cut lead response time under 10 seconds.",
      ctaText: "Book My Live Demo",
      accentColor: "#4F46E5",
      fields: ["full_name", "phone", "email", "company"],
      submissions: 48,
    },
    created_at: "2026-11-18T10:00:00.000Z",
  },
  {
    id: "ssss1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    asset_type: "ad_creative",
    name: "Instagram Carousel — 10x Sales Velocity",
    page_schema_json: {
      platform: "Instagram & Facebook",
      scheduledFor: "2026-12-07T11:30:00.000Z",
      caption: "Stop juggling 6 tabs for calls, WhatsApp, and CRM. Meet CallSync — built for high-velocity revenue teams.",
    },
    created_at: "2026-12-03T15:00:00.000Z",
  },
  {
    id: "ssss1111-1111-1111-1111-000000000003",
    org_id: DEMO_ORG.id,
    asset_type: "media",
    name: "CallSync Enterprise Deck 2026.pdf",
    file_url: "/assets/revos-deck-2026.pdf",
    created_at: "2026-11-22T12:00:00.000Z",
  },
];

export const DEMO_WORKFLOWS: WorkflowRule[] = [
  {
    id: "wwww1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    name: "Missed Call -> Instant WhatsApp + Callback Task",
    description: "Automatically message caller on missed inbound call and create 15-min callback task",
    module: "call",
    trigger_event: "call_ended",
    conditions_json: [{ field: "status", op: "equals", value: "missed" }],
    actions_json: [
      { type: "send_whatsapp", config: { template: "missed_call_callback" } },
      { type: "create_task", config: { title: "Missed Call Callback", due_minutes: "15" } },
    ],
    flow_canvas_json: {
      nodes: [
        { id: "w1-1", position: { x: 220, y: 20 }, data: { label: "Trigger: Call Ended" } },
        { id: "w1-2", position: { x: 220, y: 120 }, data: { label: "Condition: Status == missed" } },
        { id: "w1-3", position: { x: 80, y: 230 }, data: { label: "Action: Send WhatsApp (missed_call_callback)" } },
        { id: "w1-4", position: { x: 360, y: 230 }, data: { label: "Action: Create Callback Task (+15m)" } },
      ],
      edges: [
        { id: "we1", source: "w1-1", target: "w1-2" },
        { id: "we2", source: "w1-2", target: "w1-3" },
        { id: "we3", source: "w1-2", target: "w1-4" },
      ],
    },
    is_active: true,
    runs_count: 142,
    created_at: "2026-11-10T09:00:00.000Z",
  },
  {
    id: "wwww1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    name: "New Meta Lead -> Round-Robin Assign & Welcome Email",
    description: "Assigns incoming Meta Ads leads and dispatches welcome email",
    module: "lead",
    trigger_event: "lead_created",
    conditions_json: [{ field: "source", op: "equals", value: "meta_ads" }],
    actions_json: [
      { type: "assign_user", config: { strategy: "round_robin" } },
      { type: "send_email", config: { template: "Enterprise Proposal Follow-up" } },
    ],
    flow_canvas_json: {
      nodes: [
        { id: "w2-1", position: { x: 220, y: 20 }, data: { label: "Trigger: Lead Created" } },
        { id: "w2-2", position: { x: 220, y: 120 }, data: { label: "Condition: Source == meta_ads" } },
        { id: "w2-3", position: { x: 80, y: 230 }, data: { label: "Action: Round-Robin Assign Agent" } },
        { id: "w2-4", position: { x: 360, y: 230 }, data: { label: "Action: Send Welcome Email" } },
      ],
      edges: [
        { id: "we4", source: "w2-1", target: "w2-2" },
        { id: "we5", source: "w2-2", target: "w2-3" },
        { id: "we6", source: "w2-2", target: "w2-4" },
      ],
    },
    is_active: true,
    runs_count: 89,
    created_at: "2026-11-12T09:00:00.000Z",
  },
];

export const DEMO_IMPORT_LOGS: ImportLog[] = [
  {
    id: "iiii1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    uploaded_by: DEMO_AGENTS[0].id,
    file_name: "q4_saas_founders_india.csv",
    total_rows: 250,
    success_rows: 244,
    failed_rows: 6,
    created_at: "2026-12-03T11:20:00.000Z",
  },
  {
    id: "iiii1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    uploaded_by: DEMO_AGENTS[1].id,
    file_name: "indiamart_nov_leads.csv",
    total_rows: 120,
    success_rows: 118,
    failed_rows: 2,
    created_at: "2026-12-05T16:40:00.000Z",
  },
];

export const DEMO_NOTES: TimelineNote[] = [
  {
    id: "nnnn1111-1111-1111-1111-000000000001",
    org_id: DEMO_ORG.id,
    contact_id: DEMO_CONTACTS[0].id,
    author_id: DEMO_AGENTS[0].id,
    kind: "quote",
    content: "Generated Quotation #QT-2026-104 for CallSync Enterprise Suite (Annual) — ₹1,20,000",
    meta: { amount: "120000" },
    created_at: "2026-12-06T05:10:00.000Z",
  },
  {
    id: "nnnn1111-1111-1111-1111-000000000002",
    org_id: DEMO_ORG.id,
    contact_id: DEMO_CONTACTS[0].id,
    author_id: DEMO_AGENTS[1].id,
    kind: "payment_link",
    content: "Sent Razorpay Payment Link (₹24,000) — Status: Paid",
    meta: { link: "https://rzp.io/i/revos-demo-01", status: "paid" },
    created_at: "2026-12-06T05:45:00.000Z",
  },
];

export const DEMO_PRODUCT_CATEGORIES: ProductCategoryItem[] = [
  { id: "cat-1", org_id: DEMO_ORG.id, name: "Software", description: "SaaS licenses & AI subscriptions" },
  { id: "cat-2", org_id: DEMO_ORG.id, name: "Hardware", description: "IP phones, gateways & headsets" },
  { id: "cat-3", org_id: DEMO_ORG.id, name: "Services", description: "WhatsApp API & CPaaS setup packs" },
  { id: "cat-4", org_id: DEMO_ORG.id, name: "Consulting", description: "Onboarding & custom workflow engineering" },
];

export const DEMO_MANUFACTURERS: ManufacturerItem[] = [
  { id: "mfg-1", org_id: DEMO_ORG.id, name: "Acme Cloud Systems", contact_email: "supply@acmecloud.io", country: "India", website: "https://acmecloud.io" },
  { id: "mfg-2", org_id: DEMO_ORG.id, name: "PolyCom Global", contact_email: "orders@poly.com", country: "USA", website: "https://poly.com" },
  { id: "mfg-3", org_id: DEMO_ORG.id, name: "Grandstream Networks", contact_email: "channel@grandstream.com", country: "Singapore", website: "https://grandstream.com" },
];

export const DEMO_BRANDS: BrandItem[] = [
  { id: "brd-1", org_id: DEMO_ORG.id, name: "CallSync Core", loyalty_score: 94, lead_count: 14 },
  { id: "brd-2", org_id: DEMO_ORG.id, name: "Poly HD Voice", loyalty_score: 88, lead_count: 7 },
  { id: "brd-3", org_id: DEMO_ORG.id, name: "Grandstream SIP", loyalty_score: 82, lead_count: 4 },
];

export const DEMO_QUOTATION_TEMPLATES: QuotationTemplateItem[] = [
  {
    id: "qtpl-1",
    org_id: DEMO_ORG.id,
    name: "Enterprise Standard Letterhead",
    header_text: "PROPOSAL & COMMERCIAL QUOTATION — ACME REVENUE CORP (CALLSYNC)",
    footer_text: "Valid for 14 days • 18% GST applicable • Terms: Net 15 • GSTIN: 29AABCU9603R1ZM",
    accent_color: "#4F46E5",
    is_default: true,
  },
  {
    id: "qtpl-2",
    org_id: DEMO_ORG.id,
    name: "Annual Renewal Offer Letterhead",
    header_text: "ANNUAL RENEWAL & EXPANSION QUOTE — CALLSYNC CLOUD",
    footer_text: "Includes 99.95% SLA + Priority Onboarding • Subject to Bengaluru Jurisdiction",
    accent_color: "#10B981",
    is_default: false,
  },
];

export const DEMO_VOICE_GREETINGS: VoiceGreetingItem[] = [
  { id: "vg-1", org_id: DEMO_ORG.id, name: "Main Reception Welcome (English + Hindi)", category: "welcome", duration_sec: 14, script_text: "Welcome to CallSync Revenue Corp. Press 1 for Sales, 2 for Support, or 9 for AI Concierge.", file_name: "main_welcome_v2.mp3", created_at: "2026-12-01T09:15:00.000Z" },
  { id: "vg-2", org_id: DEMO_ORG.id, name: "Ambient Hold Music + Queue Position", category: "hold_music", duration_sec: 45, script_text: "All advisors are assisting callers. Your estimated wait time is under 1 minute.", file_name: "ambient_hold_loop.wav", created_at: "2026-12-02T11:30:00.000Z" },
  { id: "vg-3", org_id: DEMO_ORG.id, name: "Post-Call CSAT Rating Prompt (1-5)", category: "feedback_ivr", duration_sec: 11, script_text: "Thank you for speaking with us. Please rate your experience from 1 to 5 on your keypad.", file_name: "csat_ivr_prompt.mp3", created_at: "2026-12-03T14:20:00.000Z" },
  { id: "vg-4", org_id: DEMO_ORG.id, name: "After-Hours Voicemail Prompt", category: "voicemail", duration_sec: 12, script_text: "Our office is currently closed. Leave your name and number after the beep for an instant callback.", file_name: "after_hours_vm.mp3", created_at: "2026-12-04T18:00:00.000Z" },
];

export const DEMO_SMS_SENDERS: SmsSenderIdItem[] = [
  { id: "sid-1", org_id: DEMO_ORG.id, sender_id: "BIZOXS", entity_id: "PE_1101994821", route: "Transactional / OTP", approval_status: "approved" },
  { id: "sid-2", org_id: DEMO_ORG.id, sender_id: "ACMEOS", entity_id: "PE_1101994822", route: "Service Explicit", approval_status: "approved" },
  { id: "sid-3", org_id: DEMO_ORG.id, sender_id: "BXPRMO", entity_id: "PE_1101994829", route: "Promotional", approval_status: "pending" },
];

export const DEMO_SMTP_ACCOUNTS: SmtpAccountItem[] = [
  { id: "smtp-1", org_id: DEMO_ORG.id, email: "deals@acmerevos.io", host: "smtp.resend.com", port: 587, verified: true, dkim_status: "valid", spf_status: "valid" },
  { id: "smtp-2", org_id: DEMO_ORG.id, email: "support@acmerevos.io", host: "smtp.resend.com", port: 465, verified: true, dkim_status: "valid", spf_status: "valid" },
];

export const DEMO_MASTER_LISTS: MasterListItem[] = [
  { id: "ml-1", org_id: DEMO_ORG.id, list_type: "tags", label: "priority", color: "#F43F5E", is_active: true },
  { id: "ml-2", org_id: DEMO_ORG.id, list_type: "tags", label: "enterprise", color: "#4F46E5", is_active: true },
  { id: "ml-3", org_id: DEMO_ORG.id, list_type: "call_dispositions", label: "Interested - Demo Scheduled", color: "#10B981", is_active: true },
  { id: "ml-4", org_id: DEMO_ORG.id, list_type: "call_dispositions", label: "Proposal Sent", color: "#0EA5E9", is_active: true },
  { id: "ml-5", org_id: DEMO_ORG.id, list_type: "call_dispositions", label: "Callback Requested", color: "#F59E0B", is_active: true },
  { id: "ml-6", org_id: DEMO_ORG.id, list_type: "break_hold_reasons", label: "Lunch Break", color: "#F59E0B", is_active: true },
  { id: "ml-7", org_id: DEMO_ORG.id, list_type: "break_hold_reasons", label: "Tea / Coffee", color: "#8B5CF6", is_active: true },
  { id: "ml-8", org_id: DEMO_ORG.id, list_type: "issue_types", label: "telephony", color: "#4F46E5", is_active: true },
  { id: "ml-9", org_id: DEMO_ORG.id, list_type: "issue_types", label: "billing", color: "#10B981", is_active: true },
  { id: "ml-10", org_id: DEMO_ORG.id, list_type: "customer_statuses", label: "Active VIP", color: "#10B981", is_active: true },
  { id: "ml-11", org_id: DEMO_ORG.id, list_type: "customer_statuses", label: "Onboarding", color: "#0EA5E9", is_active: true },
  { id: "ml-12", org_id: DEMO_ORG.id, list_type: "task_types", label: "follow_up", color: "#4F46E5", is_active: true },
  { id: "ml-13", org_id: DEMO_ORG.id, list_type: "task_types", label: "demo", color: "#10B981", is_active: true },
  { id: "ml-14", org_id: DEMO_ORG.id, list_type: "quotation_statuses", label: "Sent", color: "#0EA5E9", is_active: true },
  { id: "ml-15", org_id: DEMO_ORG.id, list_type: "quotation_statuses", label: "Approved", color: "#10B981", is_active: true },
];

export const DEMO_GOOGLE_MEET_LOGS: GoogleMeetLogItem[] = [
  { id: "gm-1", org_id: DEMO_ORG.id, contact_id: DEMO_CONTACTS[0].id, agent_id: DEMO_AGENTS[0].id, meeting_title: "CallSync 45-Seat Architecture Demo", meet_url: "https://meet.google.com/bxo-demo-01", duration_min: 38, attendance_status: "completed", scheduled_at: "2026-12-06T05:00:00.000Z" },
  { id: "gm-2", org_id: DEMO_ORG.id, contact_id: DEMO_CONTACTS[1].id, agent_id: DEMO_AGENTS[1].id, meeting_title: "Nova Retail WhatsApp Automation Walkthrough", meet_url: "https://meet.google.com/bxo-demo-02", duration_min: 25, attendance_status: "completed", scheduled_at: "2026-12-06T07:00:00.000Z" },
  { id: "gm-3", org_id: DEMO_ORG.id, contact_id: DEMO_CONTACTS[3].id, agent_id: DEMO_AGENTS[2].id, meeting_title: "Vanguard Health SLA Review", meet_url: "https://meet.google.com/bxo-demo-03", duration_min: 0, attendance_status: "no_show", scheduled_at: "2026-12-06T08:30:00.000Z" },
];

export const DEMO_CRM_ADMIN_SETTINGS: CrmAdminSettings = {
  date_format: "DD/MM/YYYY",
  call_history_retention_days: 365,
  mask_customer_phone: false,
  direct_whatsapp_app: true,
  duplicate_lead_rule: "merge",
  default_lead_stage_id: DEMO_STAGES[0].id,
  auto_lead_history_logging: true,
  smart_hot_lead_routing: true,
  bulk_action_batch_size: 250,
  default_acw_sec: 30,
  queue_auto_distribution: true,
  user_connect_mode: "webrtc",
  hybrid_vpn_mobile_calling: true,
  vpa_auto_answer_global: true,
  feedback_ivr_global: true,
  queue_show_system: true,
};

export const DEMO_LEAD_SOURCES: LeadSourceItem[] = [
  { id: "src-1", org_id: DEMO_ORG.id, name: "Website", channel_type: "organic", roi_target: 450000, followup_rule: "Instant WhatsApp welcome + assign Sales SDR", is_active: true },
  { id: "src-2", org_id: DEMO_ORG.id, name: "Social Media (Meta / Instagram)", channel_type: "paid_social", roi_target: 620000, followup_rule: "Auto-route to Hot queue within 60s", is_active: true },
  { id: "src-3", org_id: DEMO_ORG.id, name: "Email Campaign", channel_type: "email", roi_target: 280000, followup_rule: "Create follow-up task after click", is_active: true },
  { id: "src-4", org_id: DEMO_ORG.id, name: "Referrals", channel_type: "partner", roi_target: 350000, followup_rule: "Route to Senior Account Manager", is_active: true },
  { id: "src-5", org_id: DEMO_ORG.id, name: "Paid Search & Display Ads", channel_type: "paid_ads", roi_target: 510000, followup_rule: "Predictive dialer priority 1", is_active: true },
  { id: "src-6", org_id: DEMO_ORG.id, name: "Marketplaces (IndiaMART / Justdial / TradeIndia)", channel_type: "marketplace", roi_target: 750000, followup_rule: "Auto-dedupe & assign by territory", is_active: true },
];

export const DEMO_DEPARTMENT_HOURS: DepartmentHoursConfig[] = [
  {
    department: "sales",
    out_of_hours_action: "ivr",
    days: {
      Mon: { open: "09:00", close: "20:00", enabled: true },
      Tue: { open: "09:00", close: "20:00", enabled: true },
      Wed: { open: "09:00", close: "20:00", enabled: true },
      Thu: { open: "09:00", close: "20:00", enabled: true },
      Fri: { open: "09:00", close: "20:00", enabled: true },
      Sat: { open: "10:00", close: "17:00", enabled: true },
      Sun: { open: "00:00", close: "00:00", enabled: false },
    },
  },
  {
    department: "support",
    out_of_hours_action: "voicemail",
    days: {
      Mon: { open: "08:00", close: "22:00", enabled: true },
      Tue: { open: "08:00", close: "22:00", enabled: true },
      Wed: { open: "08:00", close: "22:00", enabled: true },
      Thu: { open: "08:00", close: "22:00", enabled: true },
      Fri: { open: "08:00", close: "22:00", enabled: true },
      Sat: { open: "09:00", close: "18:00", enabled: true },
      Sun: { open: "10:00", close: "16:00", enabled: true },
    },
  },
];

export const DEMO_ORG_HOLIDAYS: OrgHolidayItem[] = [
  { id: "hol-1", org_id: DEMO_ORG.id, date: "2026-01-26", name: "Republic Day", routing_message: "Closed for Republic Day. Leave a voicemail for urgent callbacks." },
  { id: "hol-2", org_id: DEMO_ORG.id, date: "2026-08-15", name: "Independence Day", routing_message: "Closed for Independence Day." },
  { id: "hol-3", org_id: DEMO_ORG.id, date: "2026-10-20", name: "Diwali Holiday", routing_message: "Happy Diwali! Support resumes at 9 AM IST." },
];

export const DEMO_AI_BOTS: AiBotConfig[] = [
  {
    id: "bot-chat-1",
    bot_type: "chat_bot",
    name: "CallSync WhatsApp & Web Q&A Bot",
    persona: "Consultative Revenue Concierge",
    welcome_prompt: "Hi! Ask me about pricing, seat packs, WhatsApp API setup, or book a live demo.",
    handoff_threshold: 0.75,
    is_active: true,
  },
  {
    id: "bot-voice-1",
    bot_type: "voice_bot",
    name: "Gemini Live Inbound Voice Bot",
    persona: "Natural Hindi + English IVR Receptionist",
    welcome_prompt: "Namaste! Welcome to Acme Revenue Corp. Tell me how I can route your call today.",
    handoff_threshold: 0.65,
    is_active: true,
  },
];
