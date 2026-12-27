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
  DEMO_ORG,
  DEMO_PRODUCTS,
  DEMO_SEGMENTS,
  DEMO_STAGES,
  DEMO_TASKS,
  DEMO_TEMPLATES,
  DEMO_TICKETS,
  DEMO_USER_GROUPS,
  DEMO_WORKFLOWS,
} from "@/lib/demo-data";
import type {
  BlockedNumberRow,
  CallRow,
  CampaignRow,
  ContactRow,
  DidNumberRow,
  DigitalAssetRow,
  ImportLogRow,
  IvrFlowRow,
  LeadRow,
  LeadStageRow,
  MessageRow,
  MessageTemplateRow,
  OrganizationRow,
  ProductRow,
  SegmentRow,
  TaskRow,
  TicketRow,
  UserGroupRow,
  UserRow,
  WorkflowRow,
} from "@/types/database";

export interface DemoDatabaseState {
  organizations: OrganizationRow[];
  users: UserRow[];
  user_groups: Array<UserGroupRow & { member_ids: string[] }>;
  segments: SegmentRow[];
  contacts: ContactRow[];
  lead_stages: LeadStageRow[];
  leads: LeadRow[];
  products: ProductRow[];
  did_numbers: DidNumberRow[];
  ivr_flows: IvrFlowRow[];
  blocked_numbers: BlockedNumberRow[];
  calls: CallRow[];
  message_templates: MessageTemplateRow[];
  messages: MessageRow[];
  tasks: TaskRow[];
  tickets: TicketRow[];
  campaigns: CampaignRow[];
  digital_assets: DigitalAssetRow[];
  workflows: WorkflowRow[];
  import_logs: ImportLogRow[];
}

function cloneInitial(): DemoDatabaseState {
  return {
    organizations: [structuredClone(DEMO_ORG) as unknown as OrganizationRow],
    users: structuredClone(DEMO_AGENTS) as unknown as UserRow[],
    user_groups: structuredClone(DEMO_USER_GROUPS) as unknown as Array<UserGroupRow & { member_ids: string[] }>,
    segments: structuredClone(DEMO_SEGMENTS) as unknown as SegmentRow[],
    contacts: structuredClone(DEMO_CONTACTS) as unknown as ContactRow[],
    lead_stages: structuredClone(DEMO_STAGES) as unknown as LeadStageRow[],
    leads: structuredClone(DEMO_LEADS) as unknown as LeadRow[],
    products: structuredClone(DEMO_PRODUCTS) as unknown as ProductRow[],
    did_numbers: structuredClone(DEMO_DIDS) as unknown as DidNumberRow[],
    ivr_flows: structuredClone(DEMO_IVR_FLOWS) as unknown as IvrFlowRow[],
    blocked_numbers: structuredClone(DEMO_BLOCKED) as unknown as BlockedNumberRow[],
    calls: structuredClone(DEMO_CALLS) as unknown as CallRow[],
    message_templates: structuredClone(DEMO_TEMPLATES) as unknown as MessageTemplateRow[],
    messages: structuredClone(DEMO_MESSAGES) as unknown as MessageRow[],
    tasks: structuredClone(DEMO_TASKS) as unknown as TaskRow[],
    tickets: structuredClone(DEMO_TICKETS) as unknown as TicketRow[],
    campaigns: structuredClone(DEMO_CAMPAIGNS) as unknown as CampaignRow[],
    digital_assets: structuredClone(DEMO_ASSETS) as unknown as DigitalAssetRow[],
    workflows: structuredClone(DEMO_WORKFLOWS) as unknown as WorkflowRow[],
    import_logs: structuredClone(DEMO_IMPORT_LOGS) as unknown as ImportLogRow[],
  };
}

const globalForDemo = globalThis as unknown as { __revosDemoDb?: DemoDatabaseState };

export function getDemoDb(): DemoDatabaseState {
  if (!globalForDemo.__revosDemoDb) {
    globalForDemo.__revosDemoDb = cloneInitial();
  }
  return globalForDemo.__revosDemoDb;
}

export function normalizePhoneNumber(rawPhone: string, defaultCountryCode = "+91"): string {
  const stripped = rawPhone.replace(/[\s\-().]/g, "");
  if (!stripped) return "";
  if (stripped.startsWith("+")) return stripped;
  if (stripped.startsWith("00")) return `+${stripped.slice(2)}`;
  if (stripped.length === 10 && /^[6-9]\d{9}$/.test(stripped)) {
    return `${defaultCountryCode}${stripped}`;
  }
  return `+${stripped}`;
}
