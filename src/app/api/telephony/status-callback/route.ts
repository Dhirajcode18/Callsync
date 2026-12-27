import { NextResponse } from "next/server";
import { z } from "zod";
import { upsertCallRecord } from "@/lib/dal/calls";
import { analyzeCallWithAI } from "@/lib/ai/call-intelligence";
import { enqueueBackgroundJob } from "@/lib/jobs/runner";
import { evaluateWorkflows } from "@/lib/workflows/engine";
import { runAutonomousAgent } from "@/lib/agents/agent-engine";
import { DEMO_ORG } from "@/lib/demo-data";
import type { CallDirection, CallStatus } from "@/types/database";

const StatusCallbackSchema = z.object({
  CallSid: z.string().min(1),
  CallStatus: z.enum(["initiated","ringing","in-progress","completed","missed","failed","voicemail"]),
  CallDuration: z.coerce.number().int().min(0).default(0),
  From: z.string().default("+918045681000"),
  To: z.string().default("+919820010001"),
  Direction: z.string().default("outbound"),
  RecordingUrl: z.string().optional().nullable(),
  Transcript: z.string().optional().nullable(),
  orgId: z.string().optional(),
  contactId: z.string().optional().nullable(),
  leadId: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  try {
    const secret = process.env.TELEPHONY_WEBHOOK_SECRET;
    if (secret && req.headers.get("x-webhook-secret") !== secret) {
      return NextResponse.json({error:"Invalid callback secret"},{status:403});
    }
    if (!secret && process.env.NODE_ENV === "production") {
      return NextResponse.json({error:"Configure the telephony callback secret"},{status:503});
    }
    const raw = await req.json().catch(() => null);
    const payload = StatusCallbackSchema.parse(raw);
    const orgId = payload.orgId || DEMO_ORG.id;

    const status = (
      ["initiated", "ringing", "in-progress", "completed", "missed", "failed", "voicemail"].includes(
        payload.CallStatus
      )
        ? payload.CallStatus
        : "completed"
    ) as CallStatus;

    const direction = (
      ["inbound", "outbound", "predictive", "progressive", "obd"].includes(payload.Direction)
        ? payload.Direction
        : "outbound"
    ) as CallDirection;

    const call = await upsertCallRecord(
      orgId,
      {
        provider_call_sid: payload.CallSid,
        from_number: payload.From,
        to_number: payload.To,
        direction,
        status,
        duration_sec: payload.CallDuration,
        recording_url: payload.RecordingUrl ?? null,
        contact_id: payload.contactId ?? null,
        lead_id: payload.leadId ?? null,
      },
      true
    );

    const job = enqueueBackgroundJob(
      "call_post_processing",
      async () => {
        if (["initiated","ringing","in-progress"].includes(status)) return;
        if (payload.RecordingUrl || payload.Transcript) {
          await analyzeCallWithAI({
            orgId,
            providerCallSid: payload.CallSid,
            fromNumber: payload.From,
            toNumber: payload.To,
            recordingUrl: payload.RecordingUrl,
            transcript: payload.Transcript,
          });
        }
        await evaluateWorkflows({
          orgId,
          module: "call",
          triggerEvent: "call_ended",
          payload: {
            call_id: call.id,
            status,
            direction,
            duration_sec: payload.CallDuration,
            contact_id: payload.contactId,
            lead_id: payload.leadId,
          },
        });
        await runAutonomousAgent({
          orgId,
          agentId: "agent-voice-analyst", eventKey: "call:"+call.id+":"+status,
          objective: `Analyze ended ${direction} call (${status}, ${payload.CallDuration}s) and schedule follow-up if needed`,
          context: { contact_id: payload.contactId, lead_id: payload.leadId, call_id: call.id },
        });
      },
      { idempotencyKey: `call_cb:${orgId}:${payload.CallSid}:${status}` }
    );

    return NextResponse.json({
      ok: true,
      callId: call.id,
      callSid: payload.CallSid,
      status,
      durationSec: payload.CallDuration,
      backgroundJob: job,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid callback payload", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
