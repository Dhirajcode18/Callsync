import { NextResponse } from "next/server";
import { upsertCallRecord } from "@/lib/dal/calls";
import { resolveInboundCallRouting } from "@/lib/telephony/routing";

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let params: Record<string, string> = {};
    if (contentType.includes("application/json")) {
      params = await req.json();
    } else {
      const form = await req.formData().catch(() => null);
      if (form) {
        form.forEach((v, k) => {
          params[k] = String(v);
        });
      }
    }

    const from = params.From || "+919820010001";
    const to = params.To || "+918045681000";
    const callSid = params.CallSid || `CA_${Date.now()}`;

    const decision = await resolveInboundCallRouting({ from, to });

    await upsertCallRecord(
      decision.orgId,
      {
        provider_call_sid: callSid,
        from_number: from,
        to_number: to,
        direction: "inbound",
        status: decision.action === "reject" ? "failed" : "ringing",
        agent_id: decision.stickyAgentId || null,
      },
      true
    );

    return new NextResponse(decision.twiml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml",
        "X-RevOS-Routing-Action": decision.action,
        "X-RevOS-Routing-Reason": decision.reason,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
