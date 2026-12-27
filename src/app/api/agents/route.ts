import { connection, NextResponse } from "next/server";
import { FleetError } from "@/lib/agents/agent-engine";
import { AuthError, requireRole } from "@/lib/auth/session";
import { listAgentsSnapshot } from "@/lib/agents/agent-engine";

export async function GET() {
  await connection();
  try {
    const session = await requireRole(["super_admin"]);
    const snapshot = await listAgentsSnapshot(session.orgId);
    return NextResponse.json({
      ok: true,
      orgId: session.orgId,
      ...snapshot,
      providers: {
        whatsapp:
          process.env.WHATSAPP_ORG_ID === session.orgId &&
          Boolean(
            process.env.WHATSAPP_PHONE_NUMBER_ID &&
            process.env.WHATSAPP_TOKEN &&
            !process.env.WHATSAPP_TOKEN.includes("xxxx"),
          ),
        razorpay:
          process.env.RAZORPAY_ORG_ID === session.orgId &&
          Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      },
    });
  } catch (err) {
    if (err instanceof AuthError || err instanceof FleetError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
