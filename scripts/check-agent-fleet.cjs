/* Run with node --env-file=.env.local scripts/check-agent-fleet.cjs
   Direct Next route tests. All PostgreSQL changes are rolled back. */
const { Client } = require("pg");
const { randomUUID, createHmac } = require("node:crypto");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
const url = new URL(process.env.DATABASE_URL);
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.port, "55432");
assert(!url.search);
const db = new Client({ connectionString: url.href });
// Nested app transactions must never commit the enclosing fixture transaction.
global.businessPool = {
  query: db.query.bind(db),
  connect: async () => ({
    query: (sql, args) =>
      db.query(
        {
          BEGIN: "SAVEPOINT fleet",
          COMMIT: "RELEASE SAVEPOINT fleet",
          ROLLBACK: "ROLLBACK TO SAVEPOINT fleet",
        }[sql] || sql,
        args,
      ),
    release() {},
  }),
};
global.fetch = async () => {
  throw Error("External requests disabled");
};
for (const key of Object.keys(process.env))
  if (/TELEPHONY_WEBHOOK|GEMINI|OPENAI|TWILIO|RAZORPAY|WHATSAPP|SARVAM|RESEND|REVOS_WEBHOOK/.test(key))
    delete process.env[key];
const token = randomUUID(),
  slug = "fleet-" + randomUUID(),
  email = slug + "@example.invalid";
let signedIn = true;
require("tsx/cjs");
const serverPath = require.resolve("next/server");
const server = require(serverPath);
require.cache[serverPath].exports = { ...server, connection: async () => {} };
const headersPath = require.resolve("next/headers");
const original = require(headersPath);
require.cache[headersPath].exports = {
  ...original,
  cookies: async () => new Map(signedIn ? [["bos_token", { value: token }]] : []),
};
const { digest } = require("../src/lib/db/identity.ts");
const { getRecentJobLogs } = require("../src/lib/jobs/runner.ts");
const route = (path) => require("../src/app/api/" + path + "/route.ts");
const findings = [];
function check(label, ok, detail = "") {
  console.log(ok ? "PASS" : "FAIL", label, detail);
  if (!ok) {
    findings.push(label);
    process.exitCode = 1;
  }
}
async function request(path, data, headers = {}) {
  const api = route(path);
  const res =
    data === undefined
      ? await api.GET()
      : await api.POST(
          new Request("http://localhost/api/" + path, {
            method: "POST",
            headers: { "content-type": "application/json", ...headers },
            body: JSON.stringify(data),
          }),
          { params: Promise.resolve({ orgSlug: slug }) },
        );
  const body = await res.json();
  return { ...body, http: res.status };
}
const snapshot = () => request("agents");
const config = (agentId, autonomyMode, isActive = true) =>
  request("agents/config", { agentId, autonomyMode, isActive });
const run = (agentId, objective) => request("agents/run", { agentId, objective });
const decide = (approvalId, decision) => request("agents/approvals", { approvalId, decision });
async function main() {
  await db.connect();
  try {
    await db.query("BEGIN");
    const q = async (sql, ...args) => (await db.query(sql, args)).rows;
    const [{ id: org }] = await q(
      "INSERT INTO organizations(name,slug) VALUES('Fleet test',$1) RETURNING id",
      slug,
    );
    const [{ id: user }] = await q(
      "INSERT INTO accounts(email,password_hash) VALUES($1,'fixture') RETURNING id",
      email,
    );
    await q(
      "INSERT INTO users(id,org_id,email,full_name,role) VALUES($1,$2,$3,'Tester','super_admin')",
      user,
      org,
      email,
    );
    await q(
      "INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '5 min')",
      digest(token),
      user,
    );
    await q(
      "INSERT INTO lead_stages(org_id,name,sort_order,status_type) VALUES($1,'New',1,'open'),($1,'Qualified',2,'open')",
      org,
    );
    const dal = require("../src/lib/dal/leads.ts");
    const { contact } = await dal.upsertContactByPhone(
      org,
      { full_name: "Fixture One", phone: "+12025550101" },
      true,
    );
    const lead = await dal.createOrUpdateLead(
      org,
      { contact_id: contact.id, source: "webhook", deal_value: 12000 },
      true,
    );
    const counts = async () =>
      (
        await q(
          "SELECT (SELECT count(*) FROM tasks WHERE org_id=$1)::int tasks,(SELECT count(*) FROM tickets WHERE org_id=$1)::int tickets,(SELECT count(*) FROM messages WHERE org_id=$1)::int messages,(SELECT stage_id FROM leads WHERE id=$2) stage",
          org,
          lead.id,
        )
      )[0];
    const snap = await snapshot();
    assert.equal(snap.agents?.length, 6, JSON.stringify(snap.error));
    check("Workspace Admin loads six agents", true);
    check(
      "Fresh workspace has zero counters",
      snap.agents.every((a) => !a.runsCount && !a.actionsExecuted),
    );
    if (process.argv.includes("--browser")) {
      const result = await require("./check-agent-browser.cjs")(request);
      check("Edge component flows", Array.isArray(result), result);
      return;
    }
    const ids = snap.agents.map((a) => a.id);
    const supervisor = ids[5];
    for (const a of snap.agents) {
      const id = a.id;
      await config(id, "autonomous");
      const r = await run(id);
      check(a.name + " Run Now", r.run?.status === "completed", r.run?.summary || r.error);
      await config(id, "human_in_loop");
      const before = await counts();
      const pending = await run(id, "Create follow-up task");
      const ap = (await snapshot()).approvals[0];
      check(
        a.name + " holds writes",
        pending.run?.status === "awaiting_approval" &&
          JSON.stringify(before) === JSON.stringify(await counts()),
      );
      const denied = await decide(ap.id, "reject");
      check(
        a.name + " reject prevents write",
        denied.approval?.status === "rejected" && JSON.stringify(before) === JSON.stringify(await counts()),
      );
      check(a.name + " rejected run closed", (await snapshot()).runs[0].status !== "awaiting_approval");
      await run(id, "Create follow-up task");
      const next = (await snapshot()).approvals[0];
      check(a.name + " selects requested task", next.toolName === "create_followup_task", next.toolName);
      const approved = await decide(next.id, "approve");
      check(
        a.name + " approved tool executes",
        approved.http === 200 && !!approved.executionDetail,
        approved.executionDetail?.split(" (ID")[0],
      );
      check(
        a.name + " approve creates one task",
        approved.http === 200 && (await counts()).tasks === before.tasks + 1,
        approved.error,
      );
    }
    const ap = (await snapshot()).approvals[0];
    const prev = await counts();
    await decide(ap.id, "approve");
    check("Repeat approval does not duplicate task", (await counts()).tasks === prev.tasks);
    await run(supervisor, "Create follow-up task");
    const first = (await snapshot()).approvals[0];
    await run(supervisor, "Schedule callback");
    await decide(first.id, "approve");
    const pair = (await snapshot()).runs.slice(0, 2);
    check(
      "Out-of-order approval closes correct run",
      pair[1].status === "completed" && pair[0].status === "awaiting_approval",
    );
    await config(supervisor, "autonomous", false);
    check(
      "Paused agent cannot execute a pending approval",
      (await decide(pair[0].id, "approve")).http === 409,
    );
    const paused = await run(supervisor, "Create follow-up task");
    check("Paused agent blocked", paused.http >= 400, paused.http);
    const { listAgentsSnapshot } = require("../src/lib/agents/agent-engine.ts");
    check(
      "Settings isolated between organizations",
      (await listAgentsSnapshot(randomUUID())).agents[5].isActive,
    );
    await config(supervisor, "copilot");
    const co = await run(supervisor, "Create follow-up task");
    check("Co-Pilot waits for confirmation", co.run?.status === "awaiting_approval", co.run?.summary);
    await config(supervisor, "autonomous");
    for (const objective of [
      "Qualify hot inbound leads and send WhatsApp follow-up",
      "Audit overdue tasks and escalate urgent SLA tickets",
      "Generate Razorpay payment link for Priya Nair (₹45,000)",
      "Move top qualified lead to Demo stage",
      "Show me all leads",
    ]) {
      const before = await counts();
      const r = await run(supervisor, objective);
      const after = await counts();
      if (objective.startsWith("Show"))
        check("Read-only command leaves data unchanged", JSON.stringify(before) === JSON.stringify(after));
      if (objective.startsWith("Audit"))
        check(
          "Audit sees PostgreSQL tickets",
          r.run?.steps[1].detail.includes(before.tickets + " urgent open tickets"),
        );
      if (objective.startsWith("Move"))
        check(
          "Missing stage never reports a different stage as success",
          !r.run?.summary.startsWith("Moved lead") || r.run.summary.includes('"Demo"'),
        );
      if (objective.startsWith("Generate"))
        check("Missing payment recipient never substituted", !r.run?.summary.includes("Fixture One"));
      if (objective.startsWith("Qualify"))
        check(
          "Bulk outreach needs a specific target",
          r.run?.status === "failed" && before.messages === after.messages,
        );
      console.log(objective, r.run?.summary || r.error, r.run?.steps[1].detail);
    }
    console.log(
      "Database effects",
      await counts(),
      await q("SELECT status,provider_msg_id FROM messages WHERE org_id=$1", org),
    );
    for (const role of ["manager", "agent", "super_admin"]) {
      await q("UPDATE users SET role=$1 WHERE id=$2", role, user);
      check(role + " access", (await snapshot()).http === (role === "super_admin" ? 200 : 403));
    }
    const manual = (agentId, objective) =>
      request("agents/run", { agentId, objective, context: { contact_id: contact.id } });
    const draft = await manual(supervisor, "Draft WhatsApp reply: Please call tomorrow");
    check("Drafts require confirmation", draft.run?.status === "awaiting_approval");
    const local = await manual(supervisor, "Send WhatsApp reply: Thanks for your enquiry");
    check(
      "Disconnected WhatsApp reports a local queue only",
      local.run?.summary.includes("queued locally") &&
        (
          await q(
            "SELECT id FROM messages WHERE org_id=$1 AND status='queued' AND provider_msg_id IS NULL AND content=$2",
            org,
            "Thanks for your enquiry",
          )
        ).length === 1,
    );
    const moved = await manual(supervisor, "Move lead to Qualified");
    check(
      "Exact stage updated",
      moved.run?.status === "completed" &&
        (await q("SELECT name FROM lead_stages WHERE id=$1", (await counts()).stage))[0].name === "Qualified",
    );
    const missing = await manual(supervisor, "Move lead to Demo");
    check(
      "Unknown stage refused",
      missing.run?.status === "failed" &&
        (await counts()).stage !==
          (await q("SELECT id FROM lead_stages WHERE org_id=$1 AND name='New'", org))[0].id,
    );
    await q(
      "INSERT INTO tickets(org_id,contact_id,subject,issue_type,status,priority,due_at) VALUES($1,$2,'Fixture overdue','general','open','medium',now()-interval '1 day')",
      org,
      contact.id,
    );
    await config(ids[3], "autonomous");
    const sla = await run(ids[3]);
    check(
      "SLA escalates existing ticket",
      sla.run?.summary.includes("Escalated 1") &&
        (await q("SELECT priority FROM tickets WHERE org_id=$1 AND subject='Fixture overdue'", org))[0]
          .priority === "urgent",
    );
    await q(
      "INSERT INTO leads(org_id,contact_id,stage_id,updated_at,created_at) SELECT org_id,contact_id,stage_id,now()-interval '10 days',now()-interval '10 days' FROM leads WHERE id=$1",
      lead.id,
    );
    check("Pipeline reports stalled deal", (await run(ids[4])).run?.summary.includes("1 stalled deals"));
    const blocked = await manual(supervisor, "Generate payment link ₹500");
    check("Payment requires approval even in autonomous mode", blocked.run?.status === "awaiting_approval");
    check(
      "Disconnected Razorpay fails without fake links",
      (await decide(blocked.run.id, "approve")).approval?.status === "failed",
    );
    const outbound = [];
    global.fetch = async (url, opts) => {
      const payload = JSON.parse(opts.body);
      outbound.push({ url, payload });
      if (url === "https://api.razorpay.com/v1/payment_links")
        return Response.json({
          id: "test",
          amount: payload.amount,
          short_url: "https://example.invalid/link",
        });
      if (url.startsWith("https://graph.facebook.com/"))
        return Response.json({ messages: [{ id: "fixture-wa-out" }] });
      throw Error("Unexpected provider");
    };
    Object.assign(process.env, {
      RAZORPAY_ORG_ID: org,
      RAZORPAY_KEY_ID: randomUUID(),
      RAZORPAY_KEY_SECRET: randomUUID(),
      WHATSAPP_ORG_ID: org,
      WHATSAPP_TOKEN: randomUUID(),
      WHATSAPP_PHONE_NUMBER_ID: "test",
    });
    const pay = await run(supervisor, "Generate Razorpay payment link for Fixture One (₹45,000)");
    const payment = await decide(pay.run.id, "approve");
    check(
      "Mock Razorpay correct payee and amount",
      payment.executionDetail?.includes("https://example.invalid/link") &&
        outbound[0]?.payload.amount === 4500000 &&
        outbound[0]?.payload.customer.name === "Fixture One",
    );
    const send = await manual(supervisor, "Send WhatsApp reply: Thanks");
    check(
      "Mock Meta acceptance recorded",
      send.run?.summary.includes("accepted by Meta") &&
        outbound[1]?.payload.text.body === "Thanks" &&
        (
          await q(
            "SELECT id FROM messages WHERE org_id=$1 AND provider_msg_id='fixture-wa-out' AND status='queued'",
            org,
          )
        ).length === 1,
    );
    delete process.env.WHATSAPP_TOKEN;
    await config(ids[0], "autonomous");
    await config(ids[1], "autonomous");
    process.env.REVOS_WEBHOOK_SECRET = randomUUID();
    signedIn = false;
    check("Signed-out request denied", (await snapshot()).http === 401);
    Object.assign(process.env, {
      WHATSAPP_APP_SECRET: randomUUID(),
      WHATSAPP_ORG_ID: org,
      WHATSAPP_PHONE_NUMBER_ID: "fixture",
    });
    const wa = {
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "fixture" },
                messages: [{ id: randomUUID(), from: "+12025550102", text: { body: "Price?" } }],
              },
            },
          ],
        },
      ],
    };
    const receipt = {
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "fixture" },
                statuses: [{ id: "fixture-wa-out", status: "delivered" }],
              },
            },
          ],
        },
      ],
    };
    const receiptResult = await request("webhooks/whatsapp", receipt, {
      "x-hub-signature-256":
        "sha256=" +
        createHmac("sha256", process.env.WHATSAPP_APP_SECRET).update(JSON.stringify(receipt)).digest("hex"),
    });
    check(
      "Signed mock delivery receipt updates Inbox",
      receiptResult.statusUpdated &&
        (await q("SELECT status FROM messages WHERE org_id=$1 AND provider_msg_id='fixture-wa-out'", org))[0]
          .status === "delivered",
    );
    const signature =
      "sha256=" +
      createHmac("sha256", process.env.WHATSAPP_APP_SECRET).update(JSON.stringify(wa)).digest("hex");
    for (const [path, data, h] of [
      [
        "webhooks/leads/[orgSlug]",
        { name: "Fixture Two", phone: "+12025550103" },
        { "x-webhook-secret": process.env.REVOS_WEBHOOK_SECRET },
      ],
      ["webhooks/whatsapp", wa, { "x-hub-signature-256": signature }],
      ...["missed", "completed"].map((CallStatus) => [
        "telephony/status-callback",
        {
          orgId: org,
          CallSid: randomUUID(),
          CallStatus,
          contactId: contact.id,
          leadId: lead.id,
          ...(CallStatus === "completed" ? { Transcript: "Please call tomorrow" } : {}),
        },
      ]),
    ]) {
      const before = await counts();
      const old = (await listAgentsSnapshot(org)).runs[0]?.id;
      const res = await request(path, data, h);
      for (
        let i = 0;
        i < 300 && getRecentJobLogs().some((j) => ["queued", "running"].includes(j.status));
        i++
      )
        await wait(20);
      const job = getRecentJobLogs()[0];
      const after = await counts();
      if (data.CallStatus)
        check(
          data.CallStatus + " creates a callback for the linked contact",
          after.tasks === before.tasks + 1 &&
            (
              await q(
                "SELECT id FROM tasks WHERE org_id=$1 AND contact_id=$2 AND title LIKE 'Call back%'",
                org,
                contact.id,
              )
            ).length > 0,
        );
      else if (path.includes("leads"))
        check(
          "Lead event creates both actions",
          after.tasks === before.tasks + 1 && after.messages === before.messages + 1,
        );
      else
        check(
          "WhatsApp requires approval on inbound message",
          (await listAgentsSnapshot(org)).approvals[0]?.toolName === "send_whatsapp_reply" &&
            after.messages === before.messages + 1,
        );
      check(
        path + " " + (data.CallStatus || ""),
        res.http < 300 &&
          job?.status === "succeeded" &&
          (await listAgentsSnapshot(org)).runs[0]?.id !== old &&
          (await listAgentsSnapshot(org)).runs[0]?.status !== "failed",
        [res.http, res.error, job?.status, job?.error],
      );
    }
    try {
      await require("../src/lib/agents/agent-engine.ts").runAutonomousAgent({
        orgId: org,
        agentId: ids[1],
        context: { contact_id: contact.id },
      });
      check("Background agent can load workspace without browser", true);
    } catch (e) {
      check("Background agent can load workspace without browser", false, e.message);
    }
    check(
      "Database stores run history",
      (await q("SELECT count(*)::int n FROM fleet_runs WHERE org_id=$1", org))[0].n > 20,
    );
    const { runAutonomousAgent, resolveAgentApproval } = require("../src/lib/agents/agent-engine.ts");
    const event = {
      orgId: org,
      agentId: ids[0],
      eventKey: "fixture-dedup",
      context: { contact_id: contact.id, lead_id: lead.id },
    };
    const once = await runAutonomousAgent(event);
    const afterOnce = await counts();
    const again = await runAutonomousAgent(event);
    check(
      "Replayed event cannot duplicate actions",
      once.id === again.id && JSON.stringify(await counts()) === JSON.stringify(afterOnce),
    );
    check(
      "Unrelated workspace cannot approve a run",
      (await resolveAgentApproval(randomUUID(), co.run.id, "approve")) === null,
    );
    const ambiguous = await runAutonomousAgent({
      orgId: org,
      agentId: supervisor,
      objective: "Create follow-up task",
    });
    check(
      "Multiple contacts require selection",
      ambiguous.status === "failed" && (await counts()).tasks === afterOnce.tasks,
    );
    delete global.__businessosAgentic;
    check("History survives in-memory reset", (await listAgentsSnapshot(org)).runs.length > 0);
    console.log("Failed checks:", findings.length);
    if (findings.length) process.exitCode = 1;
  } finally {
    await db.query("ROLLBACK");
    assert.equal((await db.query("SELECT id FROM organizations WHERE slug=$1", [slug])).rowCount, 0);
    console.log("Rollback verified");
    await db.end();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
