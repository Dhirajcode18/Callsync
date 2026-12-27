import assert from "node:assert/strict";
import { normalizePhoneNumber } from "../src/lib/dal/store-fallback";
import { parseCsvContacts, bulkImportContacts } from "../src/lib/dal/import-csv";
import { upsertContactByPhone, createOrUpdateLead } from "../src/lib/dal/leads";
import { resolveInboundCallRouting } from "../src/lib/telephony/routing";
import { analyzeCallWithAI } from "../src/lib/ai/call-intelligence";
import { evaluateConditions, evaluateWorkflows } from "../src/lib/workflows/engine";
import { enqueueBackgroundJob } from "../src/lib/jobs/runner";
import { DEMO_ORG, DEMO_AGENTS } from "../src/lib/demo-data";
import { getBackendHealth } from "../src/lib/backend-health";
import { POST as leadWebhookPost } from "../src/app/api/webhooks/leads/[orgSlug]/route";
import { GET as waVerifyGet, POST as waWebhookPost } from "../src/app/api/webhooks/whatsapp/route";
import { createTaskAction } from "../src/actions/operations";
import {
  listAgentsSnapshot,
  resolveAgentApproval,
  runAutonomousAgent,
} from "../src/lib/agents/agent-engine";

async function run() {
  assert.ok(!process.env.DATABASE_URL, "Run demo verification without DATABASE_URL. Use scripts/check-postgres.mjs for PostgreSQL.");
  assert.ok(!process.env.GEMINI_API_KEY, "Run demo verification without GEMINI_API_KEY to exercise the local AI fallback.");
  console.log("1. Testing phone normalization...");
  assert.equal(normalizePhoneNumber("98200 10001"), "+919820010001");
  assert.equal(normalizePhoneNumber("+91-98200-10001"), "+919820010001");
  assert.equal(normalizePhoneNumber("00919820010001"), "+919820010001");

  console.log("2. Testing CSV parser & deduplication...");
  const csv = `Name,Mobile,Email,Company\nTest User One,9820088001,one@test.io,One Corp\nDuplicate Aarav,+919820010001,aarav@example.com,Apex FinTech`;
  const parsed = parseCsvContacts(csv);
  assert.equal(parsed.length, 2);
  const importRes = await bulkImportContacts(
    DEMO_ORG.id,
    DEMO_AGENTS[0].id,
    "smoke_test.csv",
    parsed,
    "skip"
  );
  assert.equal(importRes.inserted, 1);
  assert.equal(importRes.skipped, 1);

  console.log("3. Testing contact upsert & lead creation...");
  const { contact } = await upsertContactByPhone(
    DEMO_ORG.id,
    { full_name: "Smoke Prospect", phone: "9820077001", company: "SmokeTech" },
    true
  );
  assert.equal(contact.phone, "+919820077001");
  const lead = await createOrUpdateLead(
    DEMO_ORG.id,
    { contact_id: contact.id, source: "meta_ads", deal_value: 95000 },
    true
  );
  assert.equal(lead.source, "meta_ads");

  console.log("4. Testing telephony blocklist & DID routing...");
  const blockedDecision = await resolveInboundCallRouting({
    from: "+919999900001",
    to: "+918045681000",
    now: new Date("2026-12-07T06:00:00.000Z"),
  });
  assert.equal(blockedDecision.action, "reject");
  assert.ok(blockedDecision.twiml.includes("<Reject"));

  const validDecision = await resolveInboundCallRouting({
    from: "+919820010001",
    to: "+918045681000",
    now: new Date("2026-12-07T05:00:00.000Z"), // Mon 10:30 IST
  });
  assert.equal(validDecision.action, "ivr");

  console.log("5. Testing AI Call Intelligence fallback...");
  const ai = await analyzeCallWithAI({
    orgId: DEMO_ORG.id,
    providerCallSid: "CA_SMOKE_01",
    fromNumber: "+918045681000",
    toNumber: "+919820077001",
    transcript: "Customer: We are interested in a demo and formal quote for 30 seats.",
  });
  assert.equal(ai.sentiment, "positive");

  console.log("6. Testing workflow condition & action engine...");
  assert.equal(
    evaluateConditions(
      [
        { field: "source", op: "in", value: ["meta_ads", "shopify"] },
        { field: "status", op: "equals", value: "open" },
      ],
      { source: "meta_ads", status: "open" }
    ),
    true
  );
  const wfReport = await evaluateWorkflows({
    orgId: DEMO_ORG.id,
    module: "lead",
    triggerEvent: "lead_created",
    payload: { contact_id: contact.id, lead_id: lead.id, source: "meta_ads" },
  });
  assert.ok(wfReport.matchedRuleCount >= 1);
  assert.ok(wfReport.executedActions.length >= 1);

  console.log("7. Testing idempotent background job runner...");
  const j1 = enqueueBackgroundJob("smoke_job", async () => {}, { idempotencyKey: "smoke:1" });
  const j2 = enqueueBackgroundJob("smoke_job", async () => {}, { idempotencyKey: "smoke:1" });
  assert.equal(j1.deduplicated, false);
  assert.equal(j2.deduplicated, true);

  console.log("8. Testing demo health, lead and WhatsApp webhook handlers, and task creation...");
  const health = await getBackendHealth();
  assert.equal(health.status, "ok");
  assert.equal(health.databaseMode, "demo_fallback");

  const leadReq = new Request("http://localhost:3000/api/webhooks/leads/demo-org?source=shopify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      full_name: "Shopify Buyer",
      phone: "9820066001",
      email: "buyer@shop.in",
      company: "ShopCart",
      deal_value: 42000,
    }),
  });
  const leadRes = await leadWebhookPost(leadReq, {
    params: Promise.resolve({ orgSlug: "demo-org" }),
  });
  assert.equal(leadRes.status, 201);
  const leadJson = await leadRes.json();
  assert.ok(leadJson.contactId && leadJson.leadId);

  const taskActionRes = await createTaskAction({
    title: "Verify Server Action",
    due_at: "2026-12-07T10:00:00.000Z",
  });
  assert.equal(taskActionRes.success, true);
  assert.ok(taskActionRes.data?.id);

  const waGetRes = await waVerifyGet(
    new Request(
      "http://localhost:3000/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=revos_whatsapp_verify_secret&hub.challenge=12345"
    )
  );
  assert.equal(await waGetRes.text(), "12345");

  const waPostRes = await waWebhookPost(
    new Request("http://localhost:3000/api/webhooks/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry: [
          {
            changes: [
              {
                value: {
                  contacts: [{ profile: { name: "WA Prospect" } }],
                  messages: [{ id: "wamid.smoke.1", from: "9820055001", text: { body: "Interested!" } }],
                },
              },
            ],
          },
        ],
      }),
    })
  );
  assert.equal(waPostRes.status, 200);
  const waJson = await waPostRes.json();
  assert.equal(waJson.receivedMessage, true);

  console.log("9. Testing Autonomous Agent Engine & Human-in-the-Loop Approval...");
  const autoRun = await runAutonomousAgent({
    orgId: DEMO_ORG.id,
    agentId: "agent-supervisor-commander",
    objective: "Audit overdue tasks and create follow-up task",
  });
  assert.equal(autoRun.status, "completed");
  assert.ok(autoRun.steps.length >= 3);

  const hitlRun = await runAutonomousAgent({
    orgId: DEMO_ORG.id,
    agentId: "agent-whatsapp-closer",
    objective: "Generate payment link for Priya Nair",
  });
  assert.equal(hitlRun.status, "awaiting_approval");
  const snap = await listAgentsSnapshot(DEMO_ORG.id);
  const latestPending = snap.approvals.find((a) => a.status === "pending");
  assert.ok(latestPending);
  const resolved = await resolveAgentApproval(DEMO_ORG.id, latestPending.id, "approve");
  assert.equal(resolved?.approval.status, "approved");

  console.log("✅ ALL BACKEND VERIFICATION CHECKS PASSED!");
}

run().catch((err) => {
  console.error("❌ Backend verification failed:", err);
  process.exit(1);
});
