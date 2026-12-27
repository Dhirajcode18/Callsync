import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireRole } from "@/lib/auth/session";
import { telephonyProvider } from "@/lib/telephony/provider";

const MonitorSchema = z.object({
  conferenceSid: z.string().min(1).default("CF_DEMO_001"),
  participantSid: z.string().min(1).default("PA_SUPERVISOR_01"),
  mode: z.enum(["listen", "whisper", "barge"]),
});

export async function POST(req: Request) {
  try {
    const session = await requireRole(["super_admin"]);
    const raw = await req.json().catch(() => ({}));
    const input = MonitorSchema.parse(raw);

    const result = await telephonyProvider.updateConferenceParticipant(input);
    return NextResponse.json({
      ...result,
      supervisorId: session.userId,
      orgId: session.orgId,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid monitor request", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
