import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { localTestEnabled } from "../auth/local-test";
import { localTestRoles } from "../auth/workspace-roles";
import type { UserRole } from "@/types/database";
import { pool } from "./pool";
export const cookieName = "bos_token";
export const digest = (value:string) => createHash("sha256").update(value).digest("hex");
export async function identity(token?:string, requestHost?:string|null) {
  token ??= (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  const result = await pool().query<{
    id: string; email: string; org_id: string; full_name: string; role: UserRole;
    is_active: boolean; selected_role: UserRole | null; slug: string; company_name: string; onboarding_pending: boolean;
  }>(
    `SELECT a.id,a.email,u.org_id,u.full_name,u.role,u.is_active,s.selected_role,o.slug,o.name AS company_name,
       o.settings @> '{"onboarding_pending": true}' AS onboarding_pending
     FROM account_sessions s
     JOIN accounts a ON s.account_id=a.id JOIN users u ON u.id=a.id
     LEFT JOIN organizations o ON o.id=u.org_id
     WHERE s.token_hash=$1 AND s.expires_at>now() AND o.access_enabled IS DISTINCT FROM false
       AND NOT EXISTS (SELECT 1 FROM client_portal_accounts c WHERE c.account_id=a.id)`,[digest(token)]);
  const profile = result.rows[0];
  if (!profile) return null;
  const testAccount = profile.email === "voice-test@example.invalid" && profile.slug === "local-voice-test" && profile.role === "agent";
  const localTester = testAccount && localTestEnabled(requestHost ?? (await headers()).get("host"));
  const testRoles = localTester ? localTestRoles : [];
  const selected = profile.selected_role;
  return {...profile, testRoles, role:selected && testRoles.includes(selected) ? selected : profile.role};
}
