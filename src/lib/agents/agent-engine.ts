import { demoState, demoConfig, demoRun, demoDecision } from "./demo-fleet";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { configured, pool } from "@/lib/db/pool";
import type { AgentDefinition, AgentRunRecord, PendingAgentApproval } from "@/types/agents";
import { INITIAL_AGENTS } from "./definitions";
import { plan, execute, type Input, type Action } from "./fleet-tools";

type Settings = Partial<Pick<AgentDefinition, "autonomyMode" | "isActive" | "systemGoal">>;
export class FleetError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}

async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
  if (!configured()) throw new FleetError("Connect PostgreSQL to run workspace agents.", 503);
  const db = await pool().connect();
  try {
    await db.query("BEGIN");
    const result = await work(db);
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export async function listAgentsSnapshot(orgId: string) {
  if (!configured()) return demoState(orgId);
  const { rows } = await pool().query(
    `SELECT s.agent_id,s.settings,count(r.id)::int runs,
    coalesce(sum(r.action_count),0)::int actions FROM fleet_settings s
    LEFT JOIN fleet_runs r USING(org_id,agent_id) WHERE s.org_id=$1 GROUP BY s.org_id,s.agent_id`,
    [orgId],
  );
  const agents = INITIAL_AGENTS.map((a) => {
    const row = rows.find((r) => r.agent_id === a.id);
    return { ...a, ...row?.settings, runsCount: row?.runs ?? 0, actionsExecuted: row?.actions ?? 0 };
  });
  const recent = await pool().query(
    `SELECT record,approval FROM fleet_runs WHERE org_id=$1 AND
    (approval->>'status'='pending' OR id IN (SELECT id FROM fleet_runs WHERE org_id=$1 ORDER BY created_at DESC LIMIT 100))
    ORDER BY created_at DESC`,
    [orgId],
  );
  return {
    agents,
    runs: recent.rows.map((r) => r.record as AgentRunRecord),
    approvals: recent.rows.flatMap((r) => (r.approval ? [r.approval as PendingAgentApproval] : [])),
  };
}

// Serialize decisions and config changes for one agent in one workspace.
async function lockAgent(db: PoolClient, org: string, id: string, patch: Settings = {}) {
  const base = INITIAL_AGENTS.find((a) => a.id === id);
  if (!base) throw new FleetError("Unknown agent", 404);
  const result = await db.query(
    `INSERT INTO fleet_settings(org_id,agent_id,settings)
    SELECT id,$2,$3::jsonb FROM organizations WHERE id=$1 AND access_enabled
    ON CONFLICT(org_id,agent_id) DO UPDATE SET settings=fleet_settings.settings||excluded.settings RETURNING settings`,
    [org, id, JSON.stringify(patch)],
  );
  if (!result.rowCount) throw new FleetError("Workspace unavailable", 403);
  return { ...base, ...result.rows[0].settings } as AgentDefinition;
}

export async function updateAgentConfig(org: string, id: string, patch: Settings) {
  if (!configured()) return demoConfig(org, id, patch);
  return transaction((db) => lockAgent(db, org, id, patch));
}

function trace(
  run: AgentRunRecord,
  kind: AgentRunRecord["steps"][number]["kind"],
  title: string,
  detail: string,
  action?: Action,
) {
  run.steps.push({
    step: run.steps.length + 1,
    kind,
    title,
    detail,
    timestamp: new Date().toISOString(),
    toolName: action?.tool,
    toolArgs: action,
  });
}

async function finish(db: PoolClient, run: AgentRunRecord, action: Action) {
  const result = await execute(db, run.orgId, run.id, action);
  run.status = result.failed ? "failed" : "completed";
  run.summary = result.detail;
  trace(run, "tool_call", action.tool, result.detail, action);
  return result.count;
}

export function runAutonomousAgent(input: Input) {
  if (!configured()) return demoRun(input);
  return transaction(async (db) => {
    const { orgId, agentId, eventKey } = input;
    const a = await lockAgent(db, orgId, agentId);
    if (eventKey) {
      const previous = await db.query(
        "SELECT record FROM fleet_runs WHERE org_id=$1 AND agent_id=$2 AND event_key=$3",
        [orgId, agentId, eventKey],
      );
      if (previous.rowCount) return previous.rows[0].record as AgentRunRecord;
    }
    if (!a.isActive && !eventKey) throw new FleetError("Agent paused. Enable it before running.");
    const run: AgentRunRecord = {
      id: randomUUID(),
      orgId,
      agentId,
      agentName: a.name,
      autonomyMode: a.autonomyMode,
      objective: input.objective?.trim() || a.systemGoal,
      createdAt: new Date().toISOString(),
      steps: [],
      summary: "",
      status: "completed",
    };
    trace(run, "thought", a.name, run.objective);
    const proposal = a.isActive
      ? await plan(db, input, a)
      : { observation: "Agent paused. Event skipped.", action: undefined };
    trace(run, "observation", "Workspace review", proposal.observation);
    run.summary = proposal.observation;
    const action = proposal.action;
    let approval: PendingAgentApproval | null = null;
    let count = 0;
    if (action) {
      if (!a.allowedTools.includes(action.tool))
        throw new FleetError("This agent cannot perform that action.", 400);
      if (
        a.autonomyMode !== "autonomous" ||
        action.tool === "generate_payment_link" ||
        input.requireReview ||
        /^draft\b/i.test(run.objective)
      ) {
        run.status = "awaiting_approval";
        run.summary = "Awaiting approval for " + action.tool.replaceAll("_", " ");
        approval = {
          id: run.id,
          orgId,
          agentId,
          agentName: a.name,
          toolName: action.tool,
          toolArgs: action,
          rationale: run.objective,
          status: "pending",
          createdAt: run.createdAt,
        };
        trace(run, "approval_required", "Review required", run.summary, action);
      } else count = await finish(db, run, action);
    } else {
      if (!a.isActive || proposal.observation.startsWith("Cannot ")) run.status = "failed";
      trace(run, "final", run.status === "failed" ? "No changes" : "Review complete", run.summary);
    }
    await db.query(
      `INSERT INTO fleet_runs(id,org_id,agent_id,event_key,record,approval,action_count)
      VALUES($1,$2,$3,$4,$5,$6,$7)`,
      [run.id, orgId, agentId, eventKey, run, approval, count],
    );
    return run;
  });
}

export function resolveAgentApproval(org: string, id: string, decision: "approve" | "reject") {
  if (!configured()) return demoDecision(org, id, decision);
  return transaction(async (db) => {
    const {
      rows: [row],
    } = await db.query("SELECT record,approval FROM fleet_runs WHERE org_id=$1 AND id::text=$2 FOR UPDATE", [
      org,
      id,
    ]);
    if (!row?.approval) return null;
    const approval: PendingAgentApproval = row.approval;
    const run: AgentRunRecord = row.record;
    if (approval.status !== "pending") throw new FleetError("Already resolved. Refresh the queue.");
    let count = 0;
    if (decision === "approve") {
      const a = await lockAgent(db, org, run.agentId);
      if (!a.isActive || !a.allowedTools.includes(approval.toolName))
        throw new FleetError("Agent paused or tool unavailable.");
      count = await finish(db, run, approval.toolArgs as Action);
      approval.status = run.status === "failed" ? "failed" : "approved";
    } else {
      approval.status = "rejected";
      run.status = "rejected";
      run.summary = "Rejected without execution.";
    }
    approval.resolvedAt = new Date().toISOString();
    trace(run, "final", approval.status, run.summary);
    await db.query("UPDATE fleet_runs SET approval=$3,record=$4,action_count=$5 WHERE org_id=$1 AND id=$2", [
      org,
      id,
      approval,
      run,
      count,
    ]);
    return { approval, executionDetail: run.summary };
  });
}
