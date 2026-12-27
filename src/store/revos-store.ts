"use client";

import { create } from "zustand";
import { callWorkspaceAction } from "@/frontend/workspace-actions";
import { syncWorkspaceSession } from "@/lib/auth/client-session";
import {
  DEMO_AGENTS,
  DEMO_ASSETS,
  DEMO_BLOCKED,
  DEMO_CALLS,
  DEMO_CAMPAIGNS,
  DEMO_CONTACTS,
  DEMO_DIDS,
  DEMO_IMPORT_LOGS,
  DEMO_IVR_FLOWS,
  DEMO_LEADS,
  DEMO_MESSAGES,
  DEMO_NOTES,
  DEMO_ORG,
  DEMO_PRODUCTS,
  DEMO_SEGMENTS,
  DEMO_STAGES,
  DEMO_TASKS,
  DEMO_TEMPLATES,
  DEMO_TICKETS,
  DEMO_USER_GROUPS,
  DEMO_WORKFLOWS,
  DEMO_PRODUCT_CATEGORIES,
  DEMO_MANUFACTURERS,
  DEMO_BRANDS,
  DEMO_QUOTATION_TEMPLATES,
  DEMO_VOICE_GREETINGS,
  DEMO_SMS_SENDERS,
  DEMO_SMTP_ACCOUNTS,
  DEMO_MASTER_LISTS,
  DEMO_GOOGLE_MEET_LOGS,
  DEMO_CRM_ADMIN_SETTINGS,
  DEMO_LEAD_SOURCES,
  DEMO_DEPARTMENT_HOURS,
  DEMO_ORG_HOLIDAYS,
  DEMO_AI_BOTS,
} from "@/lib/demo-data";
import type {
  AgentStatus,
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
  TicketStatus,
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
  MasterListType,
  GoogleMeetLogItem,
  CrmAdminSettings,
  LeadSourceItem,
  DepartmentHoursConfig,
  OrgHolidayItem,
  AiBotConfig,
} from "@/types/revos";

export interface OnboardingProgress {
  completedSteps: number[];
  skippedSteps: number[];
  connectedChannels: {
    voice: boolean;
    whatsapp: boolean;
    emailSms: boolean;
    demoMode: boolean;
  };
  bannerDismissed: boolean;
}

export interface SoftphoneState {
  isOpen: boolean;
  isMinimized: boolean;
  dialNumber: string;
  activeCallId: string | null;
  activeContactId: string | null;
  activeContactName: string;
  callState: "idle" | "dialing" | "connected" | "acw";
  startedAtMs: number | null;
  isMuted: boolean;
  isOnHold: boolean;
  showDispositionModal: boolean;
  monitorMode: { callId: string; mode: "listen" | "whisper" | "barge" } | null;
}

interface RevOSState {
  organization: Organization;
  currentAgentId: string;
  agents: AgentUser[];
  userGroups: UserGroup[];
  segments: Segment[];
  contacts: Contact[];
  leadStages: LeadStage[];
  leads: Lead[];
  products: Product[];
  dids: DidNumber[];
  ivrFlows: IvrFlow[];
  blockedNumbers: BlockedNumber[];
  calls: CallLog[];
  templates: MessageTemplate[];
  messages: MessageItem[];
  tasks: TaskItem[];
  tickets: TicketItem[];
  campaigns: CampaignItem[];
  digitalAssets: DigitalAsset[];
  workflows: WorkflowRule[];
  importLogs: ImportLog[];
  timelineNotes: TimelineNote[];
  unsubscribedEmails: Array<{ email: string; reason: string; date: string }>;
  productCategories: ProductCategoryItem[];
  manufacturers: ManufacturerItem[];
  brands: BrandItem[];
  quotationTemplates: QuotationTemplateItem[];
  voiceGreetings: VoiceGreetingItem[];
  smsSenderIds: SmsSenderIdItem[];
  smtpAccounts: SmtpAccountItem[];
  masterLists: MasterListItem[];
  googleMeetLogs: GoogleMeetLogItem[];
  crmAdminSettings: CrmAdminSettings;
  leadSources: LeadSourceItem[];
  departmentHours: DepartmentHoursConfig[];
  orgHolidays: OrgHolidayItem[];
  aiBots: AiBotConfig[];
  onboardingProgress: OnboardingProgress;

  // UI Global state
  sidebarCollapsed: boolean;
  darkMode: boolean;
  commandPaletteOpen: boolean;
  customer360ContactId: string | null;
  softphone: SoftphoneState;
  toastMessage: string | null;

  // Actions
  backendMode: "demo" | "postgres";
  hydrateFromBackend: (signal?: AbortSignal) => Promise<boolean>;
  setSidebarCollapsed: (v: boolean) => void;
  toggleDarkMode: () => void;
  setCurrentAgentId: (id: string) => void;
  inviteAgent: (payload: {
    full_name: string;
    username?: string;
    email: string;
    phone?: string;
    role: AgentUser["role"];
    assigned_did?: string;
    vpa_supported?: boolean;
    vpa_auto_answer?: boolean;
    is_active?: boolean;
  }) => void;
  updateAgentProfile: (agentId: string, patch: Partial<AgentUser>) => void;
  updateAgentRole: (agentId: string, role: AgentUser["role"]) => void;
  toggleAgentActive: (agentId: string) => void;
  updateAgentDid: (agentId: string, did: string) => void;
  softDeleteAgent: (agentId: string) => void;
  restoreAgent: (agentId: string) => void;
  toggleAgentTelephonyFlag: (agentId: string, flag: "vpa_auto_answer" | "hybrid_vpn_mobile") => void;
  updateUserGroupSettings: (groupId: string, patch: Partial<UserGroup>) => void;
  addVoiceGreeting: (g: Omit<VoiceGreetingItem, "id" | "org_id">) => void;
  deleteVoiceGreeting: (id: string) => void;
  addProductCategory: (c: Omit<ProductCategoryItem, "id" | "org_id">) => void;
  addManufacturer: (m: Omit<ManufacturerItem, "id" | "org_id">) => void;
  addBrand: (b: Omit<BrandItem, "id" | "org_id">) => void;
  addQuotationTemplate: (q: Omit<QuotationTemplateItem, "id" | "org_id">) => void;
  addMasterListItem: (list_type: MasterListType, label: string, color?: string) => void;
  deleteMasterListItem: (id: string) => void;
  addSmsSenderId: (s: Omit<SmsSenderIdItem, "id" | "org_id">) => void;
  addSmtpAccount: (a: Omit<SmtpAccountItem, "id" | "org_id">) => void;
  syncWatiTemplates: () => void;
  submitInCallSurvey: (payload: { fullName: string; phone: string; company?: string; interest: string; notes: string }) => void;
  setCommandPaletteOpen: (v: boolean) => void;
  openCustomer360: (contactId: string | null) => void;
  showToast: (msg: string) => void;
  setAgentStatus: (agentId: string, status: AgentStatus, breakReason?: string | null) => void;

  // Softphone actions
  toggleSoftphoneOpen: (open?: boolean) => void;
  setDialNumber: (num: string) => void;
  startSoftphoneCall: (phone: string, contactId?: string | null, contactName?: string) => void;
  endSoftphoneCall: () => void;
  toggleMute: () => void;
  toggleHold: () => void;
  transferCall: (targetName: string) => void;
  saveCallDisposition: (payload: {
    disposition: string;
    notes: string;
    followUpTitle?: string;
    followUpAt?: string;
    surveyInterest?: string;
  }) => void;
  dismissDisposition: () => void;
  setMonitorMode: (callId: string, mode: "listen" | "whisper" | "barge" | null) => void;

  // CRM & Tasks CRUD
  addTask: (task: Omit<TaskItem, "id" | "org_id" | "created_at">) => void;
  toggleTaskStatus: (taskId: string) => void;
  addSegment: (seg: Omit<Segment, "id" | "org_id" | "created_at">) => void;
  deleteSegment: (id: string) => void;
  addContact: (c: Omit<Contact, "id" | "org_id" | "created_at">) => Contact;
  bulkImportContacts: (
    rows: Array<{ full_name: string; phone: string; email?: string; company?: string }>,
    duplicateMode: "skip" | "update",
    fileName: string
  ) => { inserted: number; updated: number; skipped: number };
  moveLeadStage: (leadId: string, stageId: string) => void;
  bulkAssignLeads: (leadIds: string[], agentId: string) => void;
  addLead: (lead: Omit<Lead, "id" | "org_id" | "created_at" | "updated_at">) => Lead;
  addProduct: (p: Omit<Product, "id" | "org_id">) => void;
  addTimelineNote: (contactId: string, kind: TimelineNote["kind"], content: string, meta?: Record<string, string>) => void;

  // Telephony admin
  addDid: (did: Omit<DidNumber, "id" | "org_id" | "business_hours" | "holidays">) => void;
  updateDid: (didId: string, patch: Partial<DidNumber>) => void;
  addUserGroup: (grp: Omit<UserGroup, "id" | "org_id">) => void;
  addBlockedNumber: (phone: string, reason: string) => void;
  removeBlockedNumber: (id: string) => void;
  addIvrFlow: (flow: { name: string; description: string }) => IvrFlow;
  deleteIvrFlow: (id: string) => void;
  saveIvrFlow: (id: string, nodes: Array<Record<string, unknown>>, edges: Array<Record<string, unknown>>, name?: string, description?: string) => void;
  updateDepartmentHours: (dept: "sales" | "support", patch: Partial<DepartmentHoursConfig>) => void;
  addOrgHoliday: (holiday: { date: string; name: string; routing_message?: string }) => void;
  removeOrgHoliday: (id: string) => void;

  // CRM, Pipeline & Bot Admin
  saveCrmAdminSettings: (patch: Partial<CrmAdminSettings>) => void;
  addLeadStage: (stage: Omit<LeadStage, "id" | "org_id">) => void;
  updateLeadStageConfig: (stageId: string, patch: Partial<LeadStage>) => void;
  reorderLeadStages: (stageId: string, direction: "up" | "down") => void;
  addLeadSource: (src: Omit<LeadSourceItem, "id" | "org_id">) => void;
  updateLeadSource: (id: string, patch: Partial<LeadSourceItem>) => void;
  toggleLeadSource: (id: string) => void;
  updateAiBotConfig: (botType: "chat_bot" | "voice_bot", patch: Partial<AiBotConfig>) => void;
  updateOrganizationIdentity: (name: string, slug: string) => void;
  setLeadStagesList: (stages: LeadStage[]) => void;
  completeOnboardingStep: (step: number) => void;
  skipOnboardingStep: (step: number) => void;
  setOnboardingChannels: (patch: Partial<OnboardingProgress["connectedChannels"]>) => void;
  dismissOnboardingBanner: () => void;
  hydrateOnboardingProgress: () => void;

  // Omnichannel & Engage
  sendMessage: (payload: { contactId: string; channel: "whatsapp" | "sms" | "email"; content: string; mediaUrl?: string }) => void;
  assignChatAgent: (contactId: string, agentId: string) => void;
  convertChatToLead: (contactId: string) => Lead;
  addTemplate: (t: Omit<MessageTemplate, "id" | "org_id" | "created_at">) => void;
  addCampaign: (c: Omit<CampaignItem, "id" | "org_id" | "created_at">) => void;
  updateCampaignStatus: (id: string, status: CampaignItem["status"]) => void;
  addDigitalAsset: (a: Omit<DigitalAsset, "id" | "org_id" | "created_at">) => void;

  // Ticketing & Workflows
  addTicket: (t: Omit<TicketItem, "id" | "org_id" | "created_at">) => void;
  updateTicketStatus: (id: string, status: TicketStatus) => void;
  addWorkflow: (w: Omit<WorkflowRule, "id" | "org_id" | "created_at">) => void;
  toggleWorkflowActive: (id: string) => void;
  executeWorkflowRule: (id: string) => string;
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

export const useRevOSStore = create<RevOSState>((set, get) => ({
  organization: DEMO_ORG,
  currentAgentId: DEMO_AGENTS[0].id,
  agents: DEMO_AGENTS,
  userGroups: DEMO_USER_GROUPS,
  segments: DEMO_SEGMENTS,
  contacts: DEMO_CONTACTS,
  leadStages: DEMO_STAGES,
  leads: DEMO_LEADS,
  products: DEMO_PRODUCTS,
  dids: DEMO_DIDS,
  ivrFlows: DEMO_IVR_FLOWS,
  blockedNumbers: DEMO_BLOCKED,
  calls: DEMO_CALLS,
  templates: DEMO_TEMPLATES,
  messages: DEMO_MESSAGES,
  tasks: DEMO_TASKS,
  tickets: DEMO_TICKETS,
  campaigns: DEMO_CAMPAIGNS,
  digitalAssets: DEMO_ASSETS,
  workflows: DEMO_WORKFLOWS,
  importLogs: DEMO_IMPORT_LOGS,
  timelineNotes: DEMO_NOTES,
  unsubscribedEmails: [
    { email: "optout.legacy@example.com", reason: "Clicked unsubscribe link", date: "2026-11-28" },
    { email: "noreply.bounce@vendor.in", reason: "Hard bounce suppression", date: "2026-12-02" },
  ],
  productCategories: DEMO_PRODUCT_CATEGORIES,
  manufacturers: DEMO_MANUFACTURERS,
  brands: DEMO_BRANDS,
  quotationTemplates: DEMO_QUOTATION_TEMPLATES,
  voiceGreetings: DEMO_VOICE_GREETINGS,
  smsSenderIds: DEMO_SMS_SENDERS,
  smtpAccounts: DEMO_SMTP_ACCOUNTS,
  masterLists: DEMO_MASTER_LISTS,
  googleMeetLogs: DEMO_GOOGLE_MEET_LOGS,
  crmAdminSettings: DEMO_CRM_ADMIN_SETTINGS,
  leadSources: DEMO_LEAD_SOURCES,
  departmentHours: DEMO_DEPARTMENT_HOURS,
  orgHolidays: DEMO_ORG_HOLIDAYS,
  aiBots: DEMO_AI_BOTS,
  onboardingProgress: {
    completedSteps: [1],
    skippedSteps: [],
    connectedChannels: { voice: false, whatsapp: false, emailSms: false, demoMode: true },
    bannerDismissed: false,
  },

  sidebarCollapsed: false,
  darkMode: false,
  backendMode: "demo",
  commandPaletteOpen: false,
  customer360ContactId: null,
  toastMessage: null,
  softphone: {
    isOpen: true,
    isMinimized: true,
    dialNumber: "",
    activeCallId: null,
    activeContactId: null,
    activeContactName: "",
    callState: "idle",
    startedAtMs: null,
    isMuted: false,
    isOnHold: false,
    showDispositionModal: false,
    monitorMode: null,
  },

  hydrateFromBackend: async (signal) => {
    try {
      const res = await fetch("/api/bootstrap", { signal });
      if (!res.ok) return false;
      const json = await res.json();
      if (signal?.aborted) return false;
      if (json.mode === "postgres" && json.data?.organization) {
        const d = json.data;
        set((s) => ({
          ...(s.backendMode !== "postgres" || s.organization.id !== d.organization.id ? {
            timelineNotes: [],
            unsubscribedEmails: [],
            productCategories: [],
            manufacturers: [],
            brands: [],
            quotationTemplates: [],
            voiceGreetings: [],
            smsSenderIds: [],
            smtpAccounts: [],
            masterLists: [],
            googleMeetLogs: [],
            leadSources: [],
            orgHolidays: [],
            customer360ContactId: null,
            crmAdminSettings: {
              ...DEMO_CRM_ADMIN_SETTINGS,
              default_lead_stage_id: d.leadStages?.[0]?.id || "",
            },
          } : {}),
          backendMode: "postgres",
          organization: d.organization || s.organization,
          currentAgentId: json.session?.userId || d.agents?.[0]?.id || s.currentAgentId,
          agents: d.agents || [],
          userGroups: d.userGroups || [],
          segments: d.segments || [],
          contacts: d.contacts || [],
          leadStages: d.leadStages || [],
          leads: d.leads || [],
          products: d.products || [],
          dids: d.dids || [],
          ivrFlows: d.ivrFlows || [],
          blockedNumbers: d.blockedNumbers || [],
          calls: d.calls || [],
          templates: d.templates || [],
          messages: d.messages || [],
          tasks: d.tasks || [],
          tickets: d.tickets || [],
          campaigns: d.campaigns || [],
          digitalAssets: d.digitalAssets || [],
          workflows: d.workflows || [],
          importLogs: d.importLogs || [],
        }));
        if (json.session) {
          syncWorkspaceSession({
            userId: json.session.userId,
            email: json.session.email,
            fullName: json.session.fullName,
            companyName: d.organization.name,
            role: json.session.role,
            mode: "postgres",
          });
        }
        return true;
      }
      return json.mode === "demo";
    } catch {
      return false;
    }
  },

  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
  toggleDarkMode: () =>
    set((s) => {
      const next = !s.darkMode;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next);
      }
      return { darkMode: next };
    }),
  setCurrentAgentId: (id) => set({ currentAgentId: id }),
  inviteAgent: ({ full_name, username, email, phone, role, assigned_did, vpa_supported = true, vpa_auto_answer = false, is_active = true }) =>
    set((s) => ({
      agents: [
        ...s.agents,
        {
          id: makeId("usr"),
          org_id: s.organization.id,
          full_name,
          username: username || email.split("@")[0],
          email,
          phone: phone || "",
          role,
          status: "offline",
          break_reason: null,
          last_login_at: new Date().toISOString(),
          assigned_did: assigned_did || "+918045681009",
          auto_answer: vpa_auto_answer,
          vpa_auto_answer,
          vpa_supported,
          is_active,
          deleted_at: null,
        },
      ],
    })),
  updateAgentProfile: (agentId, patch) =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === agentId ? { ...a, ...patch } : a)),
    })),
  updateAgentRole: (agentId, role) =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === agentId ? { ...a, role } : a)),
    })),
  toggleAgentActive: (agentId) =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === agentId ? { ...a, is_active: !a.is_active } : a)),
    })),
  updateAgentDid: (agentId, did) =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === agentId ? { ...a, assigned_did: did } : a)),
    })),
  softDeleteAgent: (agentId) =>
    set((s) => ({
      agents: s.agents.map((a) =>
        a.id === agentId ? { ...a, is_active: false, deleted_at: new Date().toISOString() } : a
      ),
    })),
  restoreAgent: (agentId) =>
    set((s) => ({
      agents: s.agents.map((a) =>
        a.id === agentId ? { ...a, is_active: true, deleted_at: null } : a
      ),
    })),
  toggleAgentTelephonyFlag: (agentId, flag) =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === agentId ? { ...a, [flag]: !a[flag] } : a)),
    })),
  updateUserGroupSettings: (groupId, patch) =>
    set((s) => ({
      userGroups: s.userGroups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)),
    })),
  addVoiceGreeting: (g) =>
    set((s) => ({
      voiceGreetings: [{ ...g, id: makeId("vg"), org_id: s.organization.id }, ...s.voiceGreetings],
    })),
  deleteVoiceGreeting: (id) =>
    set((s) => ({ voiceGreetings: s.voiceGreetings.filter((vg) => vg.id !== id) })),
  addProductCategory: (c) =>
    set((s) => ({
      productCategories: [{ ...c, id: makeId("cat"), org_id: s.organization.id }, ...s.productCategories],
    })),
  addManufacturer: (m) =>
    set((s) => ({
      manufacturers: [{ ...m, id: makeId("mfg"), org_id: s.organization.id }, ...s.manufacturers],
    })),
  addBrand: (b) =>
    set((s) => ({
      brands: [{ ...b, id: makeId("brd"), org_id: s.organization.id }, ...s.brands],
    })),
  addQuotationTemplate: (q) =>
    set((s) => ({
      quotationTemplates: [{ ...q, id: makeId("qtpl"), org_id: s.organization.id }, ...s.quotationTemplates],
    })),
  addMasterListItem: (list_type, label, color = "#4F46E5") =>
    set((s) => ({
      masterLists: [
        { id: makeId("ml"), org_id: s.organization.id, list_type, label, color, is_active: true },
        ...s.masterLists,
      ],
    })),
  deleteMasterListItem: (id) =>
    set((s) => ({ masterLists: s.masterLists.filter((m) => m.id !== id) })),
  addSmsSenderId: (sender) =>
    set((s) => ({
      smsSenderIds: [{ ...sender, id: makeId("sid"), org_id: s.organization.id }, ...s.smsSenderIds],
    })),
  addSmtpAccount: (acct) =>
    set((s) => ({
      smtpAccounts: [{ ...acct, id: makeId("smtp"), org_id: s.organization.id }, ...s.smtpAccounts],
    })),
  syncWatiTemplates: () =>
    set((s) => {
      if (s.templates.some((t) => t.dlt_or_meta_id === "wati_sync_promo_01")) return s;
      return {
        templates: [
          {
            id: makeId("tpl"),
            org_id: s.organization.id,
            channel: "whatsapp",
            name: "wati_festival_offer_marketing",
            subject: "Marketing",
            body: "Hi {{1}}, unlock 20% off CallSync Enterprise this quarter. Reply YES to claim!",
            dlt_or_meta_id: "wati_sync_promo_01",
            approval_status: "approved",
            created_at: new Date().toISOString(),
          },
          ...s.templates,
        ],
      };
    }),
  submitInCallSurvey: ({ fullName, phone, company, interest, notes }) => {
    const contact = get().addContact({
      segment_id: null,
      owner_id: get().currentAgentId,
      full_name: fullName,
      phone,
      email: null,
      company: company || null,
      is_customer: false,
      tags: ["in-call-survey"],
      custom_fields: { interest },
    });
    get().addLead({
      contact_id: contact.id,
      stage_id: get().leadStages[0]?.id || "",
      assigned_to: get().currentAgentId,
      source: "in_call_form",
      deal_value: 65000,
      status: "open",
    });
    if (notes.trim()) {
      get().addTimelineNote(contact.id, "note", `[In-Call Survey] ${interest}: ${notes}`);
    }
    get().showToast(`Captured in-call survey for ${fullName}`);
  },
  setCommandPaletteOpen: (v) => set({ commandPaletteOpen: v }),
  openCustomer360: (contactId) => set({ customer360ContactId: contactId }),
  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) set({ toastMessage: null });
    }, 3200);
  },

  setAgentStatus: (agentId, status, breakReason = null) =>
    set((s) => ({
      agents: s.agents.map((a) =>
        a.id === agentId ? { ...a, status, break_reason: status === "break" ? breakReason || "Short Break" : null } : a
      ),
    })),

  toggleSoftphoneOpen: (open) =>
    set((s) => ({
      softphone: {
        ...s.softphone,
        isOpen: true,
        isMinimized: open !== undefined ? !open : !s.softphone.isMinimized,
      },
    })),

  setDialNumber: (num) =>
    set((s) => ({ softphone: { ...s.softphone, dialNumber: num } })),

  startSoftphoneCall: (phone, contactId = null, contactName) => {
    const cleanPhone = phone.trim() || "+919820010001";
    const matched =
      contactId
        ? get().contacts.find((c) => c.id === contactId)
        : get().contacts.find((c) => c.phone === cleanPhone);
    const callId = makeId("call");
    const newCall: CallLog = {
      id: callId,
      org_id: get().organization.id,
      contact_id: matched?.id || contactId || null,
      lead_id: get().leads.find((l) => l.contact_id === (matched?.id || contactId))?.id || null,
      agent_id: get().currentAgentId,
      provider_call_sid: `CA_${Date.now()}`,
      direction: "outbound",
      from_number: "+918045681000",
      to_number: cleanPhone,
      status: "in-progress",
      duration_sec: 0,
      created_at: new Date().toISOString(),
    };
    set((s) => ({
      calls: [newCall, ...s.calls],
      agents: s.agents.map((a) => (a.id === s.currentAgentId ? { ...a, status: "on_call" } : a)),
      softphone: {
        ...s.softphone,
        isOpen: true,
        isMinimized: false,
        dialNumber: cleanPhone,
        activeCallId: callId,
        activeContactId: matched?.id || contactId || null,
        activeContactName: contactName || matched?.full_name || "Unknown Prospect",
        callState: "connected",
        startedAtMs: Date.now(),
        isMuted: false,
        isOnHold: false,
        showDispositionModal: false,
      },
    }));
    fetch("/api/telephony/token", { method: "POST" }).catch(() => {});
  },

  endSoftphoneCall: () => {
    const sp = get().softphone;
    const elapsed = sp.startedAtMs ? Math.max(4, Math.round((Date.now() - sp.startedAtMs) / 1000)) : 12;
    set((s) => ({
      calls: s.calls.map((c) =>
        c.id === sp.activeCallId
          ? {
              ...c,
              status: "completed",
              duration_sec: elapsed,
              sentiment: "positive",
              ai_summary: "Outbound WebRTC call completed. Captured interest and next steps.",
              transcript: `Agent: Hello ${sp.activeContactName}, following up from Acme CallSync.\nCustomer: Thanks for reaching out, let's proceed with the evaluation.`,
            }
          : c
      ),
      agents: s.agents.map((a) => (a.id === s.currentAgentId ? { ...a, status: "acw" } : a)),
      softphone: {
        ...s.softphone,
        callState: "acw",
        showDispositionModal: true,
      },
    }));
  },

  toggleMute: () =>
    set((s) => ({ softphone: { ...s.softphone, isMuted: !s.softphone.isMuted } })),

  toggleHold: () =>
    set((s) => ({ softphone: { ...s.softphone, isOnHold: !s.softphone.isOnHold } })),

  transferCall: (targetName) => {
    get().showToast(`Call warm-transferred to ${targetName}`);
    get().endSoftphoneCall();
  },

  saveCallDisposition: ({ disposition, notes, followUpTitle, followUpAt, surveyInterest }) => {
    const sp = get().softphone;
    set((s) => {
      const updatedCalls = s.calls.map((c) =>
        c.id === sp.activeCallId
          ? { ...c, disposition, notes: surveyInterest ? `${notes} [Interest: ${surveyInterest}]` : notes }
          : c
      );
      const newTasks =
        followUpTitle && followUpAt
          ? [
              {
                id: makeId("task"),
                org_id: s.organization.id,
                contact_id: sp.activeContactId,
                lead_id: s.leads.find((l) => l.contact_id === sp.activeContactId)?.id || null,
                assigned_to: s.currentAgentId,
                title: followUpTitle,
                task_type: "follow_up",
                due_at: new Date(followUpAt).toISOString(),
                status: "open" as const,
                created_at: new Date().toISOString(),
              },
              ...s.tasks,
            ]
          : s.tasks;
      return {
        calls: updatedCalls,
        tasks: newTasks,
        agents: s.agents.map((a) => (a.id === s.currentAgentId ? { ...a, status: "available" } : a)),
        softphone: {
          ...s.softphone,
          activeCallId: null,
          callState: "idle",
          startedAtMs: null,
          showDispositionModal: false,
        },
      };
    });
    callWorkspaceAction("saveCallDispositionAction", {
      provider_call_sid: sp.activeCallId || `CA_${Date.now()}`,
      from_number: "+918045681000",
      to_number: sp.dialNumber || "+919820010001",
      disposition,
      notes,
      contact_id: sp.activeContactId,
      follow_up_title: followUpTitle,
      follow_up_at: followUpAt,
    }).catch(() => {});
    get().showToast("Disposition saved" + (followUpTitle ? " & follow-up task created" : ""));
  },

  dismissDisposition: () =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === s.currentAgentId ? { ...a, status: "available" } : a)),
      softphone: {
        ...s.softphone,
        activeCallId: null,
        callState: "idle",
        startedAtMs: null,
        showDispositionModal: false,
      },
    })),

  setMonitorMode: (callId, mode) => {
    set((s) => ({
      softphone: {
        ...s.softphone,
        monitorMode: mode ? { callId, mode } : null,
      },
    }));
    if (mode) {
      fetch("/api/telephony/monitor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conferenceSid: callId, mode }),
      }).catch(() => {});
      get().showToast(`Supervisor connected in ${mode.toUpperCase()} mode`);
    }
  },

  addTask: (task) => {
    set((s) => ({
      tasks: [
        {
          ...task,
          id: makeId("task"),
          org_id: s.organization.id,
          created_at: new Date().toISOString(),
        },
        ...s.tasks,
      ],
    }));
    callWorkspaceAction("createTaskAction", task).catch(() => {});
  },

  toggleTaskStatus: (taskId) => {
    const current = get().tasks.find((t) => t.id === taskId);
    const nextStatus = current?.status === "completed" ? "open" : "completed";
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              completed_at: nextStatus === "completed" ? new Date().toISOString() : null,
            }
          : t
      ),
    }));
    callWorkspaceAction("updateTaskStatusAction", { task_id: taskId, status: nextStatus }).catch(() => {});
  },

  addSegment: (seg) => {
    set((s) => ({
      segments: [
        { ...seg, id: makeId("seg"), org_id: s.organization.id, created_at: new Date().toISOString() },
        ...s.segments,
      ],
    }));
    callWorkspaceAction("createSegmentAction", seg).catch(() => {});
  },

  deleteSegment: (id) =>
    set((s) => ({ segments: s.segments.filter((seg) => seg.id !== id) })),

  addContact: (c) => {
    const created: Contact = {
      ...c,
      id: makeId("contact"),
      org_id: get().organization.id,
      created_at: new Date().toISOString(),
    };
    set((s) => ({ contacts: [created, ...s.contacts] }));
    callWorkspaceAction("createContactAction", {
      id: created.id,
      full_name: c.full_name,
      phone: c.phone,
      email: c.email || "",
      company: c.company || undefined,
      tags: c.tags,
    }).catch(() => {});
    return created;
  },

  bulkImportContacts: (rows, duplicateMode, fileName) => {
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const state = get();
    const contactsCopy = [...state.contacts];

    for (const row of rows) {
      if (!row.phone || !row.full_name) {
        skipped++;
        continue;
      }
      const existingIdx = contactsCopy.findIndex((c) => c.phone === row.phone);
      if (existingIdx >= 0) {
        if (duplicateMode === "update") {
          contactsCopy[existingIdx] = {
            ...contactsCopy[existingIdx],
            full_name: row.full_name,
            email: row.email || contactsCopy[existingIdx].email,
            company: row.company || contactsCopy[existingIdx].company,
          };
          updated++;
        } else {
          skipped++;
        }
      } else {
        contactsCopy.unshift({
          id: makeId("contact"),
          org_id: state.organization.id,
          segment_id: state.segments[0]?.id || null,
          owner_id: state.currentAgentId,
          full_name: row.full_name,
          phone: row.phone,
          email: row.email || null,
          company: row.company || null,
          is_customer: false,
          tags: ["csv-import"],
          custom_fields: {},
          created_at: new Date().toISOString(),
        });
        inserted++;
      }
    }

    const log: ImportLog = {
      id: makeId("imp"),
      org_id: state.organization.id,
      uploaded_by: state.currentAgentId,
      file_name: fileName,
      total_rows: rows.length,
      success_rows: inserted + updated,
      failed_rows: skipped,
      created_at: new Date().toISOString(),
    };

    set((s) => ({
      contacts: contactsCopy,
      importLogs: [log, ...s.importLogs],
    }));

    const csvText = [
      "full_name,phone,email,company",
      ...rows.map((r) => `${r.full_name},${r.phone},${r.email || ""},${r.company || ""}`),
    ].join("\n");
    callWorkspaceAction("bulkImportCsvAction", {
      file_name: fileName,
      csv_text: csvText,
      duplicate_rule: duplicateMode,
    }).catch(() => {});

    return { inserted, updated, skipped };
  },

  moveLeadStage: (leadId, stageId) => {
    const stage = get().leadStages.find((st) => st.id === stageId);
    set((s) => ({
      leads: s.leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              stage_id: stageId,
              status: stage?.is_closed_won ? "won" : "open",
              updated_at: new Date().toISOString(),
            }
          : l
      ),
    }));
    callWorkspaceAction("moveLeadStageAction", { lead_id: leadId, stage_id: stageId }).catch(() => {});
  },

  bulkAssignLeads: (leadIds, agentId) => {
    set((s) => ({
      leads: s.leads.map((l) => (leadIds.includes(l.id) ? { ...l, assigned_to: agentId } : l)),
    }));
    callWorkspaceAction("bulkAssignLeadsAction", { lead_ids: leadIds, agent_id: agentId }).catch(() => {});
  },

  addLead: (lead) => {
    const state = get();
    const { duplicate_lead_rule, smart_hot_lead_routing } = state.crmAdminSettings;
    const existing = state.leads.find((l) => l.contact_id === lead.contact_id && l.status === "open");

    if (existing) {
      if (duplicate_lead_rule === "block") {
        state.showToast("Duplicate Lead Guard: blocked existing contact lead");
        return existing;
      }
      if (duplicate_lead_rule === "merge") {
        const merged: Lead = {
          ...existing,
          deal_value: Math.max(existing.deal_value, lead.deal_value),
          source: lead.source || existing.source,
          updated_at: new Date().toISOString(),
        };
        set((s) => ({
          leads: s.leads.map((l) => (l.id === existing.id ? merged : l)),
        }));
        state.showToast("Duplicate Lead Guard: merged into active lead");
        return merged;
      }
    }

    let routedAgent = lead.assigned_to || null;
    if (smart_hot_lead_routing && (lead.deal_value >= 100000 || lead.stage_id === state.leadStages[0]?.id)) {
      const topAvailable =
        state.agents.find((a) => a.is_active && !a.deleted_at && (a.role === "manager" || a.role === "super_admin") && a.status === "available") ||
        state.agents.find((a) => a.is_active && !a.deleted_at && a.status === "available");
      if (topAvailable) routedAgent = topAvailable.id;
    }

    const created: Lead = {
      ...lead,
      assigned_to: routedAgent,
      id: makeId("lead"),
      org_id: state.organization.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    set((s) => ({ leads: [created, ...s.leads] }));
    if (existing && duplicate_lead_rule === "allow_with_flag") {
      state.showToast("Duplicate Lead Guard: created with duplicate flag");
    }
    callWorkspaceAction("createLeadAction", {
      contact_id: created.contact_id,
      stage_id: created.stage_id,
      assigned_to: created.assigned_to,
      source: created.source,
      deal_value: created.deal_value,
    }).catch(() => {});
    return created;
  },

  addProduct: (p) => {
    set((s) => ({
      products: [{ ...p, id: makeId("prod"), org_id: s.organization.id }, ...s.products],
    }));
    callWorkspaceAction("createProductAction", p).catch(() => {});
  },

  addTimelineNote: (contactId, kind, content, meta) =>
    set((s) => ({
      timelineNotes: [
        {
          id: makeId("note"),
          org_id: s.organization.id,
          contact_id: contactId,
          author_id: s.currentAgentId,
          kind,
          content,
          meta,
          created_at: new Date().toISOString(),
        },
        ...s.timelineNotes,
      ],
    })),

  addDid: (did) =>
    set((s) => ({
      dids: [
        {
          ...did,
          id: makeId("did"),
          org_id: s.organization.id,
          assigned_at: did.assigned_at || new Date().toISOString(),
          business_hours: s.dids[0]?.business_hours || {},
          holidays: s.dids[0]?.holidays || [],
        },
        ...s.dids,
      ],
    })),

  updateDid: (didId, patch) => {
    set((s) => ({
      dids: s.dids.map((d) => (d.id === didId ? { ...d, ...patch } : d)),
    }));
    if (patch.route_type) {
      callWorkspaceAction("updateDidRoutingAction", {
        did_id: didId,
        route_type: patch.route_type,
        route_target_id: patch.route_target_id,
      }).catch(() => {});
    }
  },

  addUserGroup: (grp) =>
    set((s) => ({
      userGroups: [...s.userGroups, { ...grp, id: makeId("grp"), org_id: s.organization.id }],
    })),

  addBlockedNumber: (phone, reason) => {
    set((s) => ({
      blockedNumbers: [
        { id: makeId("blk"), org_id: s.organization.id, phone_number: phone, reason, created_at: new Date().toISOString() },
        ...s.blockedNumbers,
      ],
    }));
    callWorkspaceAction("addBlockedNumberAction", { phone_number: phone, reason }).catch(() => {});
  },

  removeBlockedNumber: (id) =>
    set((s) => ({ blockedNumbers: s.blockedNumbers.filter((b) => b.id !== id) })),

  addIvrFlow: ({ name, description }) => {
    const flow: IvrFlow = {
      id: makeId("ivr"),
      org_id: get().organization.id,
      name,
      description,
      nodes_json: [
        { id: "1", position: { x: 220, y: 40 }, data: { label: `Welcome: ${name}` } },
        { id: "2", position: { x: 220, y: 150 }, data: { label: "DTMF Menu (1=Sales, 2=Support)" } },
      ],
      edges_json: [{ id: "e1-2", source: "1", target: "2", animated: true }],
      created_at: new Date().toISOString(),
    };
    set((s) => ({ ivrFlows: [...s.ivrFlows, flow] }));
    return flow;
  },

  deleteIvrFlow: (id) =>
    set((s) => ({ ivrFlows: s.ivrFlows.filter((f) => f.id !== id) })),

  saveIvrFlow: (id, nodes, edges, name, description) => {
    const existing = get().ivrFlows.find((f) => f.id === id);
    set((s) => ({
      ivrFlows: s.ivrFlows.map((f) =>
        f.id === id
          ? {
              ...f,
              name: name || f.name,
              description: description ?? f.description,
              nodes_json: nodes,
              edges_json: edges,
            }
          : f
      ),
    }));
    callWorkspaceAction("saveIvrFlowAction", {
      id,
      name: name || existing?.name || "Main IVR",
      nodes_json: nodes,
      edges_json: edges,
    }).catch(() => {});
  },

  updateDepartmentHours: (dept, patch) =>
    set((s) => ({
      departmentHours: s.departmentHours.map((d) =>
        d.department === dept ? { ...d, ...patch } : d
      ),
    })),

  addOrgHoliday: ({ date, name, routing_message }) => {
    set((s) => ({
      orgHolidays: [
        ...s.orgHolidays,
        {
          id: makeId("hol"),
          org_id: s.organization.id,
          date,
          name,
          routing_message: routing_message || `Closed for ${name}.`,
        },
      ],
    }));
    callWorkspaceAction("addOrgHolidayAction", { date, name, routing_message }).catch(() => {});
  },

  removeOrgHoliday: (id) =>
    set((s) => ({ orgHolidays: s.orgHolidays.filter((h) => h.id !== id) })),

  saveCrmAdminSettings: (patch) => {
    const next = { ...get().crmAdminSettings, ...patch };
    set((s) => ({
      crmAdminSettings: next,
      organization: {
        ...s.organization,
        settings: {
          ...s.organization.settings,
          date_format: next.date_format,
        },
      },
    }));
    callWorkspaceAction("saveCrmSettingsAction", next).catch(() => {});
  },

  addLeadStage: (stage) => {
    set((s) => ({
      leadStages: [...s.leadStages, { ...stage, id: makeId("stg"), org_id: s.organization.id }],
    }));
    callWorkspaceAction("saveLeadStageAction", {
      name: stage.name,
      color: stage.color,
      sort_order: stage.sort_order,
      is_closed_won: stage.is_closed_won,
      status_type: stage.status_type || "open",
      assigned_group_ids: stage.assigned_group_ids || [],
      tags: stage.tags || [],
    }).catch(() => {});
  },

  updateLeadStageConfig: (stageId, patch) =>
    set((s) => ({
      leadStages: s.leadStages.map((st) => (st.id === stageId ? { ...st, ...patch } : st)),
    })),

  reorderLeadStages: (stageId, direction) =>
    set((s) => {
      const sorted = s.leadStages.slice().sort((a, b) => a.sort_order - b.sort_order);
      const idx = sorted.findIndex((st) => st.id === stageId);
      if (idx < 0) return s;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return s;
      const copy = [...sorted];
      [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
      return {
        leadStages: copy.map((st, i) => ({ ...st, sort_order: i + 1 })),
      };
    }),

  addLeadSource: (src) => {
    set((s) => ({
      leadSources: [{ ...src, id: makeId("src"), org_id: s.organization.id }, ...s.leadSources],
    }));
    callWorkspaceAction("saveLeadSourceAction", src).catch(() => {});
  },

  updateLeadSource: (id, patch) =>
    set((s) => ({
      leadSources: s.leadSources.map((src) => (src.id === id ? { ...src, ...patch } : src)),
    })),

  toggleLeadSource: (id) =>
    set((s) => ({
      leadSources: s.leadSources.map((src) =>
        src.id === id ? { ...src, is_active: !src.is_active } : src
      ),
    })),

  updateAiBotConfig: (botType, patch) => {
    const existing = get().aiBots.find((b) => b.bot_type === botType);
    const updated = existing ? { ...existing, ...patch } : undefined;
    set((s) => ({
      aiBots: s.aiBots.map((b) => (b.bot_type === botType ? { ...b, ...patch } : b)),
    }));
    if (updated) {
      callWorkspaceAction("saveAiBotConfigAction", updated).catch(() => {});
    }
  },

  sendMessage: async ({ contactId, channel, content, mediaUrl }) => {
    const orgId = get().organization.id;
    const pending: MessageItem = {
      id: makeId("msg"), org_id: orgId, contact_id: contactId,
      assigned_agent_id: get().currentAgentId, channel, direction: "outbound",
      content, media_url: mediaUrl || null, status: "queued", created_at: new Date().toISOString(),
    };
    set((state) => ({ messages: [...state.messages, pending] }));
    const result = await callWorkspaceAction("sendOmnichannelMessageAction", {
      contact_id: contactId, channel, content, media_url: mediaUrl || "",
    }).catch(() => null);
    if (get().organization.id !== orgId) return;
    const saved: MessageItem = result?.success ? result.data : { ...pending, status: "failed" };
    set((state) => ({
      messages: state.messages.map((message) => message.id === pending.id ? saved : message),
    }));
    if (saved.status === "failed") get().showToast("Send failed. Check channel settings and recipient details.");
  },

  assignChatAgent: (contactId, agentId) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.contact_id === contactId ? { ...m, assigned_agent_id: agentId } : m)),
    })),

  convertChatToLead: (contactId) => {
    const existing = get().leads.find((l) => l.contact_id === contactId);
    if (existing) return existing;
    return get().addLead({
      contact_id: contactId,
      stage_id: get().leadStages[0].id,
      assigned_to: get().currentAgentId,
      source: "whatsapp",
      deal_value: 45000,
      status: "open",
    });
  },

  addTemplate: (t) => {
    set((s) => ({
      templates: [
        { ...t, id: makeId("tpl"), org_id: s.organization.id, created_at: new Date().toISOString() },
        ...s.templates,
      ],
    }));
    callWorkspaceAction("createTemplateAction", t).catch(() => {});
  },

  addCampaign: (c) => {
    set((s) => ({
      campaigns: [
        { ...c, id: makeId("cmp"), org_id: s.organization.id, created_at: new Date().toISOString() },
        ...s.campaigns,
      ],
    }));
    callWorkspaceAction("createCampaignAction", {
      name: c.name,
      channel: c.channel,
      dialer_mode: c.dialer_mode,
      segment_id: c.segment_id,
      template_id: c.template_id,
      budget: c.budget,
      scheduled_at: c.scheduled_at,
    }).catch(() => {});
  },

  updateCampaignStatus: (id, status) =>
    set((s) => ({
      campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, status } : c)),
    })),

  addDigitalAsset: (a) =>
    set((s) => ({
      digitalAssets: [
        { ...a, id: makeId("ast"), org_id: s.organization.id, created_at: new Date().toISOString() },
        ...s.digitalAssets,
      ],
    })),

  addTicket: (t) => {
    set((s) => ({
      tickets: [
        { ...t, id: makeId("tkt"), org_id: s.organization.id, created_at: new Date().toISOString() },
        ...s.tickets,
      ],
    }));
    callWorkspaceAction("createTicketAction", t).catch(() => {});
  },

  updateTicketStatus: (id, status) => {
    set((s) => ({
      tickets: s.tickets.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
    callWorkspaceAction("updateTicketStatusAction", { ticket_id: id, status }).catch(() => {});
  },

  addWorkflow: (w) => {
    set((s) => ({
      workflows: [
        { ...w, id: makeId("wf"), org_id: s.organization.id, runs_count: 0, created_at: new Date().toISOString() },
        ...s.workflows,
      ],
    }));
    callWorkspaceAction("createWorkflowAction", {
      name: w.name,
      description: w.description,
      module: w.module,
      trigger_event: w.trigger_event,
      conditions_json: w.conditions_json as Array<{ field: string; op: "equals" | "not_equals" | "contains" | "in"; value: string | string[] }>,
      actions_json: w.actions_json as Array<{ type: "send_whatsapp" | "send_sms" | "send_email" | "create_task" | "create_ticket" | "assign_user" | "update_lead_stage"; config?: Record<string, string | number | boolean> }>,
    }).catch(() => {});
  },

  toggleWorkflowActive: (id) =>
    set((s) => ({
      workflows: s.workflows.map((w) => (w.id === id ? { ...w, is_active: !w.is_active } : w)),
    })),

  executeWorkflowRule: (id) => {
    const rule = get().workflows.find((w) => w.id === id);
    if (!rule) return "Rule not found";
    set((s) => ({
      workflows: s.workflows.map((w) => (w.id === id ? { ...w, runs_count: (w.runs_count || 0) + 1 } : w)),
    }));
    const actionNames = rule.actions_json.map((a) => a.type).join(", ");
    get().showToast(`Executed "${rule.name}" -> ${actionNames}`);
    return `Executed ${rule.actions_json.length} action(s): ${actionNames}`;
  },

  updateOrganizationIdentity: (name, slug) =>
    set((s) => ({
      organization: { ...s.organization, name, slug },
    })),

  setLeadStagesList: (stages) => set({ leadStages: stages }),

  completeOnboardingStep: (step) =>
    set((s) => {
      const next: OnboardingProgress = {
        ...s.onboardingProgress,
        completedSteps: Array.from(new Set([...s.onboardingProgress.completedSteps, step])).sort(),
        skippedSteps: s.onboardingProgress.skippedSteps.filter((n) => n !== step),
        bannerDismissed: false,
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem("businessos_onboarding_v1", JSON.stringify(next));
      }
      return { onboardingProgress: next };
    }),

  skipOnboardingStep: (step) =>
    set((s) => {
      const next: OnboardingProgress = {
        ...s.onboardingProgress,
        skippedSteps: Array.from(new Set([...s.onboardingProgress.skippedSteps, step])).sort(),
        completedSteps: s.onboardingProgress.completedSteps.filter((n) => n !== step),
        bannerDismissed: false,
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem("businessos_onboarding_v1", JSON.stringify(next));
      }
      return { onboardingProgress: next };
    }),

  setOnboardingChannels: (patch) =>
    set((s) => {
      const next: OnboardingProgress = {
        ...s.onboardingProgress,
        connectedChannels: { ...s.onboardingProgress.connectedChannels, ...patch },
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem("businessos_onboarding_v1", JSON.stringify(next));
      }
      return { onboardingProgress: next };
    }),

  dismissOnboardingBanner: () =>
    set((s) => {
      const next: OnboardingProgress = { ...s.onboardingProgress, bannerDismissed: true };
      if (typeof window !== "undefined") {
        window.localStorage.setItem("businessos_onboarding_v1", JSON.stringify(next));
      }
      return { onboardingProgress: next };
    }),

  hydrateOnboardingProgress: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("businessos_onboarding_v1");
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<OnboardingProgress>;
      set((s) => ({
        onboardingProgress: {
          ...s.onboardingProgress,
          ...parsed,
          connectedChannels: {
            ...s.onboardingProgress.connectedChannels,
            ...(parsed.connectedChannels || {}),
          },
        },
      }));
    } catch {
      // ignore invalid JSON
    }
  },
}));
