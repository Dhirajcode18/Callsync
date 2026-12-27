import { NextResponse } from "next/server";
import { z } from "zod";
import { FleetError } from "@/lib/agents/agent-engine";
import { AuthError, requireRole } from "@/lib/auth/session";
import { resolveAgentApproval } from "@/lib/agents/agent-engine";

const ApprovalSchema = z.object({
  approvalId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
});

export async function POST(req: Request) {
  try {
    const session = await requireRole(["super_admin"]);
    const raw = await req.json().catch(() => ({}));
    const input = ApprovalSchema.parse(raw);

    const result = await resolveAgentApproval(session.orgId, input.approvalId, input.decision);
    if (!result) {
      return NextResponse.json({ error: "Approval item not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof AuthError || err instanceof FleetError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid approval request", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
