import { z } from "zod";
import { resendSettings } from "@/lib/resend-settings";
import { verifySession } from "@/lib/auth/session";
import { runSafeAction } from "@/lib/actions-helper";
import { getDemoDb } from "@/lib/dal/store-fallback";
import { createPostgresAdminClient } from "@/lib/db/admin";
import { createMessageRecord, createMessageTemplate } from "@/lib/dal/messages";

const SendMessageSchema = z.object({
  contact_id: z.string().min(1),
  channel: z.enum(["whatsapp", "sms", "email"]),
  content: z.string().min(1).max(4000),
  media_url: z.string().url().optional().nullable().or(z.literal("")),
});

const CreateTemplateSchema = z.object({
  channel: z.enum(["whatsapp", "sms", "email"]),
  name: z.string().min(1).max(120),
  subject: z.string().max(200).optional().nullable(),
  body: z.string().min(1).max(4000),
  dlt_or_meta_id: z.string().max(120).optional().nullable(),
});

async function lookupContactRecipient(orgId: string, contactId: string): Promise<{ phone?: string; email?: string | null }> {
  const admin = createPostgresAdminClient();
  if (admin) {
    const { data } = await admin
      .from("contacts")
      .select("phone, email")
      .eq("org_id", orgId)
      .eq("id", contactId)
      .maybeSingle();
    if (data) return { phone: data.phone, email: data.email };
  }
  const c = getDemoDb().contacts.find((ct) => ct.org_id === orgId && ct.id === contactId);
  return { phone: c?.phone, email: c?.email };
}

export async function dispatchOutboundProvider(params: {
  channel: "whatsapp" | "sms" | "email";
  orgId: string;
  mediaUrl?: string | null;
  toPhone?: string;
  toEmail?: string | null;
  content: string;
}): Promise<{ providerMsgId: string | null; status: "sent" | "queued" | "failed" }> {
  const { channel, toPhone, toEmail, content } = params;

  if (
    channel === "whatsapp" &&
    params.orgId === process.env.WHATSAPP_ORG_ID &&
    toPhone &&
    process.env.WHATSAPP_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    !process.env.WHATSAPP_TOKEN.includes("xxxx")
  ) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          signal: AbortSignal.timeout(10000),
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: toPhone.replace(/^\+/, ""),
            ...(params.mediaUrl
              ? { type: "image", image: { link: params.mediaUrl, caption: content } }
              : { type: "text", text: { body: content } }),
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const id = json?.messages?.[0]?.id;
        if (id) return { providerMsgId: id, status: "queued" };
      }
    } catch {
      // Record an unconfirmed attempt as failed below.
    }
  }

  if (channel === "email" && toEmail) {
    const mail = resendSettings(true);
    const address = toEmail.trim().toLowerCase();
    if (!mail || !z.string().email().safeParse(address).success || address.endsWith(".invalid") ||
        (mail.testRecipient && address !== mail.testRecipient)) {
      return { providerMsgId: null, status: "failed" };
    }
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${mail.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: mail.sender,
          to: [address],
          subject: "Message from CallSync",
          text: content,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.id) return { providerMsgId: json.id, status: "sent" };
      }
    } catch {
      // Record an unconfirmed attempt as failed below.
    }
  }

  if (
    channel === "sms" &&
    toPhone &&
    process.env.MSG91_AUTH_KEY &&
    !process.env.MSG91_AUTH_KEY.includes("xxxx")
  ) {
    try {
      const res = await fetch("https://control.msg91.com/api/v5/flow/", {
        method: "POST",
        headers: {
          authkey: process.env.MSG91_AUTH_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mobiles: toPhone.replace(/^\+/, ""),
          VAR1: content,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.type === "success" && json.request_id) return { providerMsgId: json.request_id, status: "queued" };
      }
    } catch {
      // Record an unconfirmed attempt as failed below.
    }
  }

  return { providerMsgId: null, status: "failed" };
}

export async function sendOmnichannelMessageAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = SendMessageSchema.parse(raw);
    const recipient = await lookupContactRecipient(session.orgId, input.contact_id);
    if (!recipient.phone && !recipient.email) throw new Error("Contact unavailable");
    const dispatch = await dispatchOutboundProvider({
      channel: input.channel,
      orgId: session.orgId,
      mediaUrl: input.media_url,
      toPhone: recipient.phone,
      toEmail: recipient.email,
      content: input.content,
    });

    return createMessageRecord(session.orgId, {
      contact_id: input.contact_id,
      assigned_agent_id: session.userId,
      channel: input.channel,
      direction: "outbound",
      provider_msg_id: dispatch.providerMsgId,
      content: input.content,
      media_url: input.media_url || null,
      status: dispatch.status,
    });
  });
}

export async function createTemplateAction(raw: unknown) {
  return runSafeAction(async () => {
    const session = await verifySession();
    const input = CreateTemplateSchema.parse(raw);
    return createMessageTemplate(session.orgId, input);
  });
}
