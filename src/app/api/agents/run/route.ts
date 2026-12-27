import { NextResponse } from "next/server";
import { z } from "zod";
import { FleetError } from "@/lib/agents/agent-engine";
import { AuthError, requireRole } from "@/lib/auth/session";
import { runAutonomousAgent } from "@/lib/agents/agent-engine";

const RunAgentSchema = z.object({
  agentId: z.string().min(1).default("agent-supervisor-commander"),
  objective: z.string().max(1000).optional(),
  context: z
    .object({ contact_id: z.string().uuid().optional(), lead_id: z.string().uuid().optional() })
    .optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireRole(["super_admin"]);
    const raw = await req.json().catch(() => null);
    const input = RunAgentSchema.parse(raw);

    const run = await runAutonomousAgent({
      orgId: session.orgId,
      agentId: input.agentId,
      objective: input.objective,
      context: input.context,
    });

    return NextResponse.json({ ok: true, run });
  } catch (err) {
    if (err instanceof AuthError || err instanceof FleetError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid agent run payload", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
