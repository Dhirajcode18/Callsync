import { invitationEmail } from "./invitation-email";
import {randomBytes} from "node:crypto";
import type {PoolClient} from "pg";
import {digest} from "@/lib/db/identity";
import {pool} from "@/lib/db/pool";
import { resendSettings } from "./resend-settings";

export const invitationRoleNames={super_admin:"Organization Admin",manager:"Manager",agent:"Agent",client:"Client"};
export type InvitationRole=keyof typeof invitationRoleNames;
export type InvitationData={email:string;role:InvitationRole;contactId?:string};
type IssuedInvitation = InvitationData & { token: string };
export type InvitationDelivery = "sent" | "unconfigured" | "test_recipient_only" | "failed";
export type InvitationSummary = {
  id: string;
  email: string;
  role: InvitationRole;
  expires_at: string;
  status: "pending" | "accepted" | "expired" | "replaced";
  delivery_status: InvitationDelivery | "pending" | "unknown";
};

export async function createInvitation(db:PoolClient,orgId:string,invite:InvitationData){
  // Callers lock the organization row first, so parallel invitations to this email supersede in order.
  const {email,role,contactId}=invite;
  await db.query(`UPDATE workspace_invitations SET revoked_at=now()
    WHERE org_id=$1 AND (email=$2 OR contact_id=$3) AND accepted_at IS NULL AND revoked_at IS NULL`,[orgId,email,contactId??null]);
  const token=randomBytes(32).toString("base64url");
  await db.query("INSERT INTO workspace_invitations(token_hash,org_id,email,role,contact_id,delivery_status) VALUES($1,$2,$3,$4,$5,'pending')",
    [digest(token),orgId,email,role,contactId??null]);
  return token;
}

export async function listWorkspaceInvitations(orgId: string, adminOnly = false) {
  const { rows } = await pool().query<InvitationSummary>(`
    SELECT id,email,role,expires_at,delivery_status,
      CASE WHEN accepted_at IS NOT NULL THEN 'accepted'
           WHEN revoked_at IS NOT NULL THEN 'replaced'
           WHEN expires_at <= now() THEN 'expired' ELSE 'pending' END AS status
    FROM workspace_invitations
    WHERE org_id=$1 AND (NOT $2::boolean OR role='super_admin')
    ORDER BY created_at DESC, id DESC LIMIT 100
  `, [orgId, adminOnly]);
  return rows;
}

export function workspaceUrl(path:string){
  const base=process.env.WORKSPACE_PUBLIC_URL || (process.env.NODE_ENV==="development"?"http://127.0.0.1:3000":null);
  if(!base)return null;
  try{
    const url=new URL(base);
    if(url.protocol!=="https:" && (process.env.NODE_ENV!=="development" || url.protocol!=="http:"))return null;
    return new URL(path,url).href;
  }catch{return null;}
}

function invitationUrl(token:string) {
  return workspaceUrl("/invite/"+token);
}
export function workspaceEmailSettings(link: string | null) {
  if (!link) return null;

  const url = new URL(link);
  const loopback = /(^|\.)localhost$|^127\.|^\[::1\]$/i.test(url.hostname.replace(/\.$/, ""));
  // Local invitation testing must not widen password reset or CRM delivery.
  if (process.env.NODE_ENV === "development" && process.env.ALLOW_LOCAL_INVITATION_EMAIL === "1" &&
      loopback && url.pathname.startsWith("/invite/")) {
    return resendSettings(false);
  }
  const mail = resendSettings(loopback);
  if (!mail?.testRecipient && (!process.env.WORKSPACE_PUBLIC_URL || url.protocol !== "https:" || loopback)) {
    return null;
  }
  return mail;
}

export async function deliverInvitations(invites: IssuedInvitation[], organization: string) {
  const results = invites.map(({ email, role, token }) => ({
    email, role, link: invitationUrl(token), delivery: "unconfigured" as InvitationDelivery,
  }));
  const settings = workspaceEmailSettings(results[0]?.link ?? null);
  if (!settings) return results;
  const { sender, apiKey, testRecipient } = settings;

  const recipients = results.flatMap((invite, index) => {
    if (testRecipient && invite.email !== testRecipient) {
      invite.delivery = "test_recipient_only";
      return [];
    }
    invite.delivery = "failed";
    // Reserved addresses used by local fixtures must never reach the provider.
    if (invite.email.endsWith(".invalid") || !invite.link) return [];
    return [{ invite, link: invite.link, token: invites[index].token }];
  });
  if (!recipients.length) return results;

  try {
    const messages = recipients.map(({ invite, link }) => ({
      from: sender,
      to: [invite.email],
      ...invitationEmail(organization, invitationRoleNames[invite.role], link),
    }));
    const endpoint = testRecipient ? "https://api.resend.com/emails" : "https://api.resend.com/emails/batch";
    const response = await fetch(endpoint, {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "Idempotency-Key": "workspace-invites-" + digest(recipients.map(({ token }) => token).join(",")),
      },
      body: JSON.stringify(testRecipient ? messages[0] : messages),
    });
    if (response.ok) {
      const result = await response.json();
      const sent = testRecipient ? [result] : result?.data;
      if (Array.isArray(sent) && sent.length === recipients.length && sent.every((item: { id?: string }) => item?.id)) {
        for (const { invite } of recipients) invite.delivery = "sent";
      }
    }
  } catch {
    // Keep the committed invitations available for sharing or replacement.
  }
  return results;
}

export async function deliverAndRecordInvitations(invites: IssuedInvitation[], organization: string) {
  const results = await deliverInvitations(invites, organization);
  if (results.length) {
    try {
      await pool().query(`
        UPDATE workspace_invitations AS invitation SET delivery_status = outcome.status
        FROM unnest($1::text[], $2::text[]) AS outcome(token_hash,status)
        WHERE invitation.token_hash = outcome.token_hash
      `, [invites.map(({token}) => digest(token)), results.map(({delivery}) => delivery)]);
    } catch {
      console.error("Could not save invitation delivery statuses");
    }
  }
  return results;
}
