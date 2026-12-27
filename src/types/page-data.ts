import type { InvitationSummary } from "@/lib/workspace-invitations";

export type Org={id:string;name:string;slug:string;access_enabled:boolean;voice_enabled:boolean;paid_chat_enabled:boolean;
  wallet_balance:string;staff:number;clients:number;sessions:number;seconds:number;sarvam:string|null;livekit:string|null};
export type Person={id:string;org_id:string;organization:string;full_name:string;email:string|null;role:string;enabled:boolean|null;account_id:string|null};
export type AuditEvent={id:string;operator_email:string;name:string;target_label:string;action:string;created_at:string};

export type PlatformData = {
  operator: string;
  organizations: Org[];
  people: Person[];
  audit: AuditEvent[];
  invitations: InvitationSummary[];
};

export type WorkspaceAccounts = {
  contacts: {id: string; full_name: string}[];
  people: {full_name: string; email: string; role: string; account_id: string; enabled: boolean; manager_id:string|null}[];
  slug: string;
  invitations: InvitationSummary[];
};

export type ClientPortalData = {
  name: string;
  full_name: string;
  appointments: {id: string; provider: string; starts_at: string; cancelled_at: string | null}[];
  tickets: {id: string; subject: string; status: string}[];
};
