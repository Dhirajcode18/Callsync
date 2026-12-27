import { NextResponse } from "next/server";
import { z } from "zod";
import { FleetError } from "@/lib/agents/agent-engine";
import { AuthError, requireRole } from "@/lib/auth/session";
import { updateAgentConfig } from "@/lib/agents/agent-engine";

const ConfigSchema = z.object({
  agentId: z.string().min(1),
  autonomyMode: z.enum(["autonomous", "human_in_loop", "copilot"]).optional(),
  isActive: z.boolean().optional(),
  systemGoal: z.string().max(600).optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireRole(["super_admin"]);
    const raw = await req.json().catch(() => ({}));
    const input = ConfigSchema.parse(raw);

    const updated = await updateAgentConfig(session.orgId, input.agentId, {
      autonomyMode: input.autonomyMode,
      isActive: input.isActive,
      systemGoal: input.systemGoal,
    });
    if (!updated) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, agent: updated });
  } catch (err) {
    if (err instanceof AuthError || err instanceof FleetError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid agent config", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
