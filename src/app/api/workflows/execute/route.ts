import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireRole } from "@/lib/auth/session";
import { evaluateWorkflows } from "@/lib/workflows/engine";
import type { WorkflowRow } from "@/types/database";

const ExecuteWorkflowSchema = z.object({
  module: z.enum(["call", "lead", "chat"]).default("lead"),
  triggerEvent: z.string().min(1).default("lead_created"),
  payload: z.record(z.string(), z.unknown()).default({}),
  rule: z.unknown().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireRole(["super_admin"]);
    const raw = await req.json().catch(() => ({}));
    const input = ExecuteWorkflowSchema.parse(raw);

    const report = await evaluateWorkflows({
      orgId: session.orgId,
      module: input.module,
      triggerEvent: input.triggerEvent,
      payload: input.payload,
      overrideRules: input.rule ? [input.rule as WorkflowRow] : undefined,
    });

    return NextResponse.json({
      ok: true,
      orgId: session.orgId,
      triggerEvent: input.triggerEvent,
      ...report,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid workflow execute payload", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
