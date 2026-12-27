import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { configured, pool } from "@/lib/db/pool";
import { upsertContactByPhone } from "@/lib/dal/leads";
import { createMessageRecord, updateMessageDeliveryStatus } from "@/lib/dal/messages";
import { enqueueBackgroundJob } from "@/lib/jobs/runner";
import { evaluateWorkflows } from "@/lib/workflows/engine";
import { runAutonomousAgent } from "@/lib/agents/agent-engine";
import { DEMO_ORG } from "@/lib/demo-data";
import type { MessageStatus } from "@/types/database";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN || (!configured() ? "revos_whatsapp_verify_secret" : null);

  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  if (mode) return NextResponse.json({error:"Verification failed"}, {status:403});
  return NextResponse.json({ ok: true, status: "WhatsApp Cloud API webhook active" });
}

export async function POST(req: Request) {
  try {
    const raw = await req.text();
    const live = configured();
    if (live) {
      const secret = process.env.WHATSAPP_APP_SECRET;
      if (!secret || !process.env.WHATSAPP_ORG_ID || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
        return NextResponse.json({error:"WhatsApp is unconfigured"}, {status:503});
      }
      const signature = Buffer.from(req.headers.get("x-hub-signature-256") || "");
      const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(raw).digest("hex"));
      if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) {
        return NextResponse.json({error:"Invalid signature"}, {status:403});
      }
    }
    const payload = JSON.parse(raw);
    const entryValue = payload?.entry?.[0]?.changes?.[0]?.value;
    const inboundMsg = entryValue?.messages?.[0];
    const senderProfile = entryValue?.contacts?.[0];
    const statusUpdate = entryValue?.statuses?.[0];

    const orgId = live ? process.env.WHATSAPP_ORG_ID! : DEMO_ORG.id;
    if (live) {
      const matches = entryValue?.metadata?.phone_number_id === process.env.WHATSAPP_PHONE_NUMBER_ID;
      if (!matches || !(await pool().query("SELECT id FROM organizations WHERE id=$1 AND access_enabled", [orgId])).rowCount) {
        return NextResponse.json({error:"Unknown WhatsApp destination"}, {status:403});
      }
    }

    let insertedMessageId: string | null = null;
    let statusUpdated = false;

    if (inboundMsg) {
      const fromPhone = String(inboundMsg.from || "+919820010001");
      const senderName = String(senderProfile?.profile?.name || "WhatsApp User");
      const textBody = String(inboundMsg?.text?.body || "[Media Attachment]");

      const { contact } = await upsertContactByPhone(
        orgId,
        {
          full_name: senderName,
          phone: fromPhone,
          tags: ["whatsapp-inbound"],
        },
        true
      );

      const msg = await createMessageRecord(
        orgId,
        {
          contact_id: contact.id,
          channel: "whatsapp",
          direction: "inbound",
          provider_msg_id: String(inboundMsg.id || `wamid_${Date.now()}`),
          content: textBody,
          status: "read",
        },
        true
      );
      insertedMessageId = msg.id;

      enqueueBackgroundJob(
        "whatsapp_chat_received_workflows",
        async () => {
          await evaluateWorkflows({
            orgId,
            module: "chat",
            triggerEvent: "chat_received",
            payload: {
              contact_id: contact.id,
              message_id: msg.id,
              channel: "whatsapp",
              content: textBody,
            },
          });
          await runAutonomousAgent({
            orgId,
            agentId: "agent-whatsapp-closer", eventKey: "wa:"+msg.provider_msg_id,
            objective: `Draft or send WhatsApp reply for inbound message from ${senderName}: "${textBody}"`,
            context: { contact_id: contact.id, message_id: msg.id },
          });
        },
        { idempotencyKey: `wa_msg:${orgId}:${msg.provider_msg_id}` }
      );
    }

    if (statusUpdate?.id && statusUpdate?.status) {
      const allowed: MessageStatus[] = ["queued", "sent", "delivered", "read", "failed", "bounced"];
      if (allowed.includes(statusUpdate.status)) {
        statusUpdated = await updateMessageDeliveryStatus(
          String(statusUpdate.id),
          statusUpdate.status as MessageStatus,
          true, orgId
        );
      }
    }

    return NextResponse.json({
      ok: true,
      receivedMessage: Boolean(inboundMsg),
      insertedMessageId,
      receivedStatus: Boolean(statusUpdate),
      statusUpdated,
      workflowTriggered: inboundMsg ? "chat_received" : null,
    });
  } catch {
    return NextResponse.json({ error: "Could not process WhatsApp event" }, { status: 500 });
  }
}
