import { NextResponse } from "next/server";
import { z } from "zod";
import { configured, pool } from "@/lib/db/pool";
import { AuthError, requireRole } from "@/lib/auth/session";
import { PostgresClient } from "@/lib/db/query";
import { bulkImportContacts, parseCsvContacts } from "@/lib/dal/import-csv";
import { getDemoDb } from "@/lib/dal/store-fallback";
import { createInvitation, deliverAndRecordInvitations, type InvitationData } from "@/lib/workspace-invitations";
import type { CsvImportResult } from "@/lib/dal/import-csv";
import type { OnboardingChannels } from "@/lib/onboarding-channels";
import { phoneHint, validOnboardingPhone } from "@/lib/onboarding-phone";

const OnboardingSchema = z.object({
  expectedOrgId: z.string().uuid().optional(),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().refine(validOnboardingPhone, phoneHint).transform(value => value.replace(" ", "")),
  invites: z
    .array(
      z.object({
        email: z.string().trim().max(254).email().toLowerCase(),
        role: z.enum(["manager", "agent"]),
      })
    )
    .max(20)
    .default([])
    .refine((invites) => new Set(invites.map(({email}) => email)).size === invites.length),
  contacts: z.object({
    fileName: z.string().trim().min(1).max(255),
    csv: z.string().min(1).max(256_000),
  }).optional(),
  channels: z.array(z.enum(["whatsapp", "sms", "email", "voice"])).max(4).default([]),
  stages: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        color: z.string().default("#4F46E5"),
        is_closed_won: z.boolean().default(false),
        status_type: z.enum(["open", "won", "lost"]).optional(),
      })
    )
    .min(1).max(50),
});

const DemoOrganizationSchema = z.object({
  orgName: z.string().trim().min(2).max(120),
  orgSlug: z.string().trim().min(2).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

function checkChannelConfiguration(channels: z.infer<typeof OnboardingSchema>["channels"]) {
  const settings: OnboardingChannels = {};
  const credentials = {
    whatsapp: ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_VERIFY_TOKEN"],
    sms: ["MSG91_AUTH_KEY"],
    email: ["RESEND_API_KEY"],
  };
  for (const channel of channels) {
    if (channel === "voice") {
      settings.voice = "provider_selection_required";
      continue;
    }
    const present = credentials[channel].every((key) => {
      const value = process.env[key]?.trim();
      return value && !/x{4,}|^123456789012345$|^revos_whatsapp_verify_secret$/i.test(value);
    });
    settings[channel] = present ? "credentials_present" : "credentials_required";
  }
  return settings;
}

export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => ({}));
    const input = OnboardingSchema.parse(raw);
    const contacts = input.contacts ? parseCsvContacts(input.contacts.csv) : [];
    if (input.contacts && (contacts.length === 0 || contacts.length > 500)) {
      return json({error:"Choose a CSV with a header and 1 to 500 contact rows."},400);
    }

    if (!configured()) {
      const {orgName, orgSlug} = DemoOrganizationSchema.parse(raw);
      const db = getDemoDb();
      db.organizations[0].name = orgName;
      db.organizations[0].slug = orgSlug;
      if (db.users[0]) {
        db.users[0].full_name = input.fullName;
        db.users[0].phone = input.phone;
      }
      const importResult = input.contacts && db.users[0]
        ? await bulkImportContacts(db.organizations[0].id, db.users[0].id, input.contacts.fileName, contacts, "update")
        : null;
      return json({
        ok: true,
        mode: "demo",
        orgSlug,
        importResult,
      });
    }

    const user = await requireRole(["super_admin"]);
    // A different tab may have changed the session since the form was opened.
    // The session remains the sole authority for all workspace queries.
    if (input.expectedOrgId !== user.orgId) {
      return json({code:"WORKSPACE_CHANGED", error:"Your workspace changed. Refresh before continuing setup."},409);
    }
    const channels = checkChannelConfiguration(input.channels);
    const db=await pool().connect();
    const issued: Array<InvitationData & { token: string }> = [];
    let workspace: { id: string; slug: string; name: string };
    let importResult: CsvImportResult | null;
    try {
      await db.query("BEGIN");
      const {rows:[org]} = await db.query(`
        SELECT id, slug, name, settings @> '{"onboarding_pending": true}' AS pending FROM organizations
        WHERE id=$1 AND access_enabled
        FOR UPDATE
      `, [user.orgId]);
      if (!org?.pending) {
        await db.query("ROLLBACK");
        if (!org) return json({error:"Workspace setup is unavailable."},403);
        return json({code:"ONBOARDING_COMPLETE", error:"Workspace setup is already complete."},409);
      }
      workspace = org;
      const updated = await db.query(`
        UPDATE users SET full_name=$3, phone=$4
        WHERE id=$1 AND org_id=$2 AND is_active AND role='super_admin'
      `, [user.userId, org.id, input.fullName, input.phone]);
      if (!updated.rowCount) {
        await db.query("ROLLBACK");
        return json({error:"Organization Admin access is required."},403);
      }
      const emails = input.invites.map(({email}) => email);
      if (emails.length) {
        const {rows: accounts} = await db.query("SELECT email FROM accounts WHERE email=ANY($1::text[])",[emails]);
        if (accounts.length) {
          await db.query("ROLLBACK");
          return json({error:`Accounts already exist for ${accounts.map(({email}) => email).join(", ")}. Remove those invites and try again.`},409);
        }
      }
      await db.query(`
        UPDATE organizations
        SET settings = (settings - 'onboarding_pending') || jsonb_build_object('onboarding_channels', $2::jsonb)
        WHERE id=$1
      `, [org.id, JSON.stringify(channels)]);
      const {rows: currentStages} = await db.query<{id: string}>(`
        SELECT id FROM lead_stages WHERE org_id=$1 ORDER BY sort_order, id FOR UPDATE
      `, [org.id]);
      for (const [i, stage] of input.stages.entries()) {
        const status = stage.status_type ?? (stage.is_closed_won ? "won" : "open");
        const values = [org.id, stage.name, stage.color, i + 1, status === "won", status];
        if (currentStages[i]) {
          await db.query(`
            UPDATE lead_stages SET name=$2,color=$3,sort_order=$4,is_closed_won=$5,status_type=$6
            WHERE org_id=$1 AND id=$7
          `, [...values, currentStages[i].id]);
        } else {
          await db.query(`
            INSERT INTO lead_stages(org_id,name,color,sort_order,is_closed_won,status_type) VALUES ($1,$2,$3,$4,$5,$6)
          `, values);
        }
      }
      await db.query(`
        DELETE FROM lead_stages s WHERE s.org_id=$1 AND s.id=ANY($2::uuid[])
        AND NOT EXISTS (SELECT 1 FROM leads l WHERE l.stage_id=s.id)
      `, [org.id, currentStages.slice(input.stages.length).map(({id}) => id)]);
      for (const invite of input.invites) {
        const token = await createInvitation(db, org.id, invite);
        issued.push({...invite, token});
      }
      importResult = input.contacts
        ? await bulkImportContacts(org.id, user.userId, input.contacts.fileName, contacts, "update", new PostgresClient(org.id, db))
        : null;
      await db.query("COMMIT");
    } catch (err) {
      await db.query("ROLLBACK");
      throw err;
    } finally { db.release(); }
    const deliveries = await deliverAndRecordInvitations(issued, workspace.name);
    const invitations = deliveries.map((invite, index) => ({
      ...invite, link: invite.link ?? `/invite/${issued[index].token}`,
    }));
    return json({ok:true,mode:"postgres",orgId:workspace.id,orgSlug:workspace.slug,invitations,importResult,channels});
  } catch (err) {
    if (err instanceof AuthError) return json({error:err.message},err.status);
    if (err instanceof z.ZodError) {
      if (err.issues.some(issue => issue.path[0] === "phone")) return json({error:phoneHint},400);
      return json({ error: "Check your workspace, pipeline, and invitation details.", issues: err.issues }, 400);
    }
    return json({ error: "Onboarding is temporarily unavailable." }, 503);
  }
}
