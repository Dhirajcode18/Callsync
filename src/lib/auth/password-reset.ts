import { randomBytes } from "node:crypto";
import { digest } from "@/lib/db/identity";
import { pool } from "@/lib/db/pool";
import { workspaceEmailSettings, workspaceUrl } from "@/lib/workspace-invitations";
import { hashPassword } from "./password";

export function passwordResetEmailConfigured() {
  return Boolean(workspaceEmailSettings(workspaceUrl("/login/reset")));
}

export async function sendPasswordReset(email: string) {
  const token = randomBytes(32).toString("base64url");
  const link = workspaceUrl("/login/reset#" + token);
  const mail = workspaceEmailSettings(link);
  if (!link || !mail || email.endsWith(".invalid") || (mail.testRecipient && email !== mail.testRecipient)) return;

  const tokenHash = digest(token);
  const issued = await pool().query(`
    INSERT INTO account_password_resets (account_id, token_hash, expires_at)
    SELECT a.id, $2, now() + interval '30 minutes'
    FROM accounts a WHERE a.email = $1 FOR UPDATE OF a
    ON CONFLICT (account_id) DO UPDATE
      SET token_hash = EXCLUDED.token_hash, requested_at = now(), expires_at = EXCLUDED.expires_at
      WHERE account_password_resets.requested_at <= now() - interval '1 minute'
    RETURNING account_id
  `, [email, tokenHash]);
  if (!issued.rowCount) return;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: "Bearer " + mail.apiKey,
      "Content-Type": "application/json",
      "Idempotency-Key": "password-reset-" + tokenHash,
    },
    body: JSON.stringify({
      from: mail.sender,
      to: [email],
      subject: "Reset your CallSync password",
      text: `Open this link to choose a new password:\n${link}\n\nThe link expires in 30 minutes and works once. If you didn't request this, you can ignore this email.`,
    }),
  });
  if (!response.ok) throw new Error("Password reset email was rejected by the provider");
}

export async function resetPassword(token: string, password: string) {
  const tokenHash = digest(token);
  const { rows: [candidate] } = await pool().query<{account_id: string}>(`
    SELECT account_id FROM account_password_resets WHERE token_hash = $1 AND expires_at > now()
  `, [tokenHash]);
  if (!candidate) return null;

  const passwordHash = await hashPassword(password);
  const db = await pool().connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT id FROM accounts WHERE id = $1 FOR UPDATE", [candidate.account_id]);
    const used = await db.query(`
      DELETE FROM account_password_resets WHERE account_id = $1 AND token_hash = $2 AND expires_at > now()
    `, [candidate.account_id, tokenHash]);
    if (!used.rowCount) {
      await db.query("ROLLBACK");
      return null;
    }
    await db.query("UPDATE accounts SET password_hash = $2 WHERE id = $1", [candidate.account_id, passwordHash]);
    await db.query("DELETE FROM account_sessions WHERE account_id = $1", [candidate.account_id]);
    const { rows: [portal] } = await db.query<{slug: string}>(`
      SELECT o.slug FROM client_portal_accounts c JOIN organizations o ON o.id = c.org_id WHERE c.account_id = $1
    `, [candidate.account_id]);
    await db.query("COMMIT");
    return portal ? "/client/" + encodeURIComponent(portal.slug) + "/login" : "/login";
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}
