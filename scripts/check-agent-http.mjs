// Local integration smoke test using a short-lived workspace and real HTTP requests.
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
const url = new URL(process.env.DATABASE_URL);
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.port, "55432");
const db = new pg.Client({ connectionString: url.href });
const slug = "fleet-" + randomUUID();
const email = slug + "@example.invalid";
const base = "http://127.0.0.1:3000/api/";
let cookie = "";
async function request(path, data) {
  const res = await fetch(base + path, {
    method: data ? "POST" : "GET",
    headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify(data),
    redirect: "error",
  });
  if (path === "auth") cookie = res.headers.get("set-cookie")?.split(";")[0] || "";
  const json = await res.json();
  return { ...json, http: res.status };
}
await db.connect();
try {
  const signup = await request("auth", {
    action: "signup",
    companyName: "Test Fleet",
    fullName: "Fleet Tester",
    slug,
    email,
    password: randomUUID(),
  });
  assert.equal(signup.http, 201);
  const workspace = await request("agents");
  assert.equal(workspace.agents?.length, 6);
  assert.equal(workspace.runs.length, 0);
  const org = workspace.orgId;
  assert.equal((await db.query("SELECT slug FROM organizations WHERE id=$1", [org])).rows[0]?.slug, slug);
  const voice = "agent-voice-analyst";
  const general = await request("agents/run", { agentId: voice, objective: "Create follow-up task." });
  assert.equal(general.run?.status, "completed");
  const task = await db.query(
    "SELECT id FROM tasks WHERE org_id=$1 AND contact_id IS NULL AND lead_id IS NULL AND title='General follow-up'",
    [org],
  );
  assert.equal(task.rowCount, 1);
  assert.ok((await request("bootstrap")).data.tasks.some((t) => t.id === task.rows[0].id));
  const named = await request("agents/run", {
    agentId: voice,
    objective: "Create follow-up task for Missing Person",
  });
  assert.equal(named.run?.status, "failed");
  assert.equal((await db.query("SELECT id FROM tasks WHERE org_id=$1", [org])).rowCount, 1);
  console.log("Empty workspace voice command, visible general task and missing customer checks passed");
  const {
    rows: [contact],
  } = await db.query(
    "INSERT INTO contacts(org_id,full_name,phone) VALUES($1,'Test Contact','+12025550105') RETURNING id",
    [org],
  );
  const agentId = "agent-supervisor-commander";
  const config = await request("agents/config", { agentId, autonomyMode: "human_in_loop" });
  assert.equal(config.http, 200);
  const result = await request("agents/run", {
    agentId,
    objective: "Create follow-up task",
    context: { contact_id: contact.id },
  });
  assert.equal(result.run?.status, "awaiting_approval");
  const approvalId = (await request("agents")).approvals[0].id;
  const approve = () => request("agents/approvals", { approvalId, decision: "approve" });
  const responses = await Promise.all([approve(), approve()]);
  assert.deepEqual(responses.map((x) => x.http).sort(), [200, 409]);
  assert.equal(
    (await db.query("SELECT id FROM tasks WHERE org_id=$1 AND contact_id=$2", [org, contact.id])).rowCount,
    1,
  );
  const after = await request("agents");
  assert.equal(after.runs[0].status, "completed");
  assert.equal(after.agents.find((a) => a.id === agentId).actionsExecuted, 1);
  console.log("HTTP workspace, config, execution, concurrent approvals, single DB task and history passed");
} finally {
  try {
    await db.query(
      "DELETE FROM organizations WHERE slug=$1 AND id IN (SELECT org_id FROM users WHERE email=$2)",
      [slug, email],
    );
    await db.query("DELETE FROM accounts WHERE email=$1", [email]);
    assert.equal((await db.query("SELECT id FROM organizations WHERE slug=$1", [slug])).rowCount, 0);
    console.log("Fixture cleanup verified");
  } finally {
    await db.end();
  }
}
