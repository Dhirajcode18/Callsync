import { NextResponse } from "next/server";
import { AuthError, verifySession } from "@/lib/auth/session";
import { telephonyProvider } from "@/lib/telephony/provider";

export async function POST() {
  try {
    const session = await verifySession();
    if (!session.isActive) {
      return NextResponse.json({ error: "Agent account is inactive" }, { status: 403 });
    }
    const result = await telephonyProvider.generateWebRtcToken(session.userId, session.orgId);
    return NextResponse.json({
      ...result,
      agentRole: session.role,
      sessionMode: session.mode,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to generate WebRTC token", details: String(err) },
      { status: 500 }
    );
  }
}
