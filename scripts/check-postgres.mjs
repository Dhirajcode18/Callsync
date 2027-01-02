import { loadEnvFile } from "node:process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { platformRequest as platformFixtureRequest } from "./platform-fixture.mjs";
import assert from "node:assert/strict";
import pg from "pg";
loadEnvFile(".env.local");
const url=new URL(process.env.DATABASE_URL);
assert.equal(url.hostname,"127.0.0.1");
assert.equal(url.pathname,"/business_os");
const db=new pg.Client({connectionString:url.href});
const base=process.env.CHECK_API_BASE || "http://127.0.0.1:3000/api/";
const password=randomUUID();
const operatorEmail = `check-operator-${randomUUID()}@example.invalid`;
const operatorToken = randomBytes(32).toString("hex");
const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const fixtures = [
  { slug: "check-" + randomUUID(), role: "manager", roleLabel: "Manager", channels: ["whatsapp", "voice"], phone: "+12025550124" },
  { slug: "check-" + randomUUID(), role: "agent", roleLabel: "Agent", channels: ["email", "sms"], phone: "+12025550125" },
].map((fixture) => ({
  ...fixture,
  email: fixture.slug + "@example.invalid",
  inviteEmail: "invite-" + fixture.slug + "@example.invalid",
}));

function browserSession() {
  let cookie = "";
  async function request(path, body, status = 200, method = body ? "POST" : "GET") {
    const headers = { "Content-Type": "application/json", cookie };
    if (method !== "GET") headers.origin = new URL(base).origin;
    if (path.startsWith("webhooks/leads/") && process.env.REVOS_WEBHOOK_SECRET) {
      headers["x-webhook-secret"] = process.env.REVOS_WEBHOOK_SECRET;
    }
    const response = await fetch(base + path, {
      method,
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45_000),
    });
    assert.equal(response.status, status, path.split("/")[0] + " returned " + response.status);
    if (response.headers.has("set-cookie")) cookie = response.headers.get("set-cookie").split(";")[0];
    return response.json();
  }
  return { request, getCookie: () => cookie, setCookie: (value) => { cookie = value; } };
}

function platformRequest(path, fields, json = false) {
  return platformFixtureRequest(base, operatorToken, path, fields, json);
}

async function changeAccess(fields) {
  return (await platformRequest("platform", fields)).status;
}

await db.connect();
try {
  assert.equal((await browserSession().request("health")).dbConnected, true);
  await db.query("INSERT INTO platform_operators(email,password_hash) VALUES($1,$2)", [operatorEmail, "session-only-test"]);
  await db.query("INSERT INTO platform_sessions VALUES($1,$2,now()+interval '10 minutes')", [hashToken(operatorToken),operatorEmail]);
  for (const [index, fixture] of fixtures.entries()) {
    const { slug, email, inviteEmail, role, roleLabel, channels, phone } = fixture;
    const { request, getCookie, setCookie } = browserSession();
    await request("bootstrap", undefined, 401);
    const companyName = `Check workspace ${index + 1}`;
    const provision = {action:"create-organization", name:companyName, slug, email};
    const signup = {action:"signup",fullName:"Test User",companyName,slug,email,password};
    await request("auth", {...signup,password:randomUUID().slice(0,5)},400);
    await request("auth", {...signup,role:"super_admin"},400);
    assert.equal((await platformRequest("invitations", provision, true)).status,400);
    assert.equal((await platformRequest("auth", signup, true)).status,403);
    const registration = await request("auth",signup,201);
    assert.equal(registration.session.role,"super_admin");
    assert.equal(await request("route-access?path=/onboarding"),null);
    const setupOrg = (await request("bootstrap")).data.organization;
    assert.equal(setupOrg.slug,slug);
    await request("auth",{...signup,slug:slug+"-duplicate"},409);
    await request("auth",{...signup,email:"other-"+email},409);
    await request("auth",undefined,200,"DELETE");
    const signIn = await request("auth", {action:"login", email, password});
    assert.equal(signIn.session.mode, "postgres");
    assert.equal(signIn.session.companyName, companyName);
    assert.equal(signIn.session.role, "super_admin");
    assert.deepEqual((await request("settings/role")).choices, []);
    await request("settings/role", {role:"agent"}, 403, "PUT");
    await db.query("UPDATE account_sessions SET selected_role='agent' WHERE token_hash=$1",
      [hashToken(getCookie().split("=")[1])]);
    assert.equal((await request("settings/role")).session.role, "super_admin");
    await request("invitations", {...provision, slug:slug + "-denied"}, 400);

    const fileName = `check-${index + 1}.csv`;
    const contactName = `CSV Contact ${index + 1}`;
    const setup = {
      expectedOrgId: setupOrg.id,
      orgName: companyName,
      orgSlug: slug,
      fullName: "Test User",
      phone: "1234567890",
      stages: [{ name: `First ${index + 1}`, color: "#2563EB" }, { name: "Closed", status_type: "won" }],
      invites: [{ email: inviteEmail, role }],
      channels,
      contacts: { fileName, csv: `Name,Phone,Email,Company\nInitial row,${phone},,Check Co\n${contactName},${phone},,Check Co\nInvalid,,,` },
    };
    await browserSession().request("onboarding", setup, 401);
    for (const expectedOrgId of [undefined, randomUUID()]) {
      const stale = await request("onboarding", {...setup, expectedOrgId}, 409);
      assert.equal(stale.code, "WORKSPACE_CHANGED");
    }
    for (const phone of ["", "123456789", "12345678901", "12345abcde", "+9112345678901"]) {
      const rejected = await request("onboarding", {...setup, phone}, 400);
      assert.match(rejected.error, /10 digits/);
    }
    if (index === 1) setup.phone = "+91 9876543210";
    const invalid = await request("onboarding", { ...setup, invites: [{ email, role }] }, 409);
    assert.match(invalid.error, /already exist/);
    const workspace = await request("onboarding", setup);
    assert.equal(workspace.mode, "postgres");
    assert.equal(workspace.importResult.inserted, 1);
    assert.equal(workspace.importResult.updated, 1);
    assert.equal(workspace.importResult.totalRows, 3);
    assert.equal(workspace.importResult.skipped, 0);
    assert.equal(workspace.importResult.failed, 1);
    assert.deepEqual(Object.keys(workspace.channels).sort(), [...channels].sort());
    assert.equal((await request("onboarding", setup, 409)).code, "ONBOARDING_COMPLETE");
    assert.deepEqual(await request("route-access?path=/onboarding"), {redirect:"/dashboard"});
    assert.equal(workspace.invitations[0].email, inviteEmail);
    const invitePath = new URL(workspace.invitations[0].link, base).pathname;
    const token = invitePath.split("/").at(-1);
    assert.match(token, /^[A-Za-z0-9_-]{43}$/);
    assert.equal((await request("invitations/" + token)).role, roleLabel);
    const initial = await request("bootstrap");
    for (const records of [initial.data.calls,initial.data.messages,initial.data.leads,initial.data.tickets,initial.data.tasks]) {
      assert.deepEqual(records, []);
    }
    assert.equal(initial.data.contacts.length, 1);
    assert.equal(initial.data.importLogs.length, 1);
    const history = (await request("settings/accounts")).invitations.filter((invite)=>invite.email===inviteEmail);
    assert.equal(history.length, 1);
    assert.equal(history[0].email, inviteEmail);
    assert.equal(history[0].delivery_status, workspace.invitations[0].delivery);
    assert.equal(history[0].status, "pending");
    if (index === 0) {
      await db.query("UPDATE workspace_invitations SET expires_at=now()-interval '1 second' WHERE id=$1 AND org_id=$2", [history[0].id, workspace.orgId]);
      assert.equal((await request("settings/accounts")).invitations.find((invite)=>invite.id===history[0].id).status, "expired");
    }
    const replacement = await request("invitations", { action:"replace", invitationId:history[0].id }, 201);
    await request("invitations", { action:"replace", invitationId:history[0].id }, 404);
    const replacementToken = new URL(replacement.link, base).pathname.split("/").at(-1);
    assert.notEqual(replacementToken, token);
    await request("invitations", { action:"accept", token, name:"Old link", password }, 410);

    if (index === 0) {
      for (const deal_value of [123, 456]) {
        await request("webhooks/leads/" + slug, { name: "Check Lead", phone: "+12025550123", deal_value }, 201);
      }
    }

    const oldCookie = getCookie();
    await request("auth", undefined, 200, "DELETE");
    setCookie(oldCookie);
    await request("bootstrap", undefined, 401);
    await request("auth", { action: "login", email, password: randomUUID() }, 401);
    await request("auth", { action: "login", email, password });
    const { data } = await request("bootstrap");
    assert.equal(data.organization.slug, slug);
    assert.deepEqual(data.organization.settings.onboarding_channels, workspace.channels);
    assert.equal(data.agents[0].email, email);
    assert.equal(data.agents[0].role, "super_admin");
    assert.deepEqual(data.leadStages.map(({name,status_type})=>[name,status_type]), [[`First ${index + 1}`,"open"],["Closed","won"]]);
    assert.equal(data.agents.length, 1);
    assert.equal(data.contacts.length, index === 0 ? 2 : 1);
    assert.equal(data.contacts.find((contact) => contact.phone === phone)?.full_name, contactName);
    assert.ok(!data.contacts.some((contact) => contact.phone === fixtures[1 - index].phone));
    assert.deepEqual(data.importLogs.map((log)=>[log.file_name,log.total_rows,log.success_rows,log.failed_rows]),[[fileName,3,2,1]]);
    assert.equal(data.leads.length, index === 0 ? 1 : 0);
    if (index === 0) assert.equal(data.leads[0].deal_value, 456);

    const teammate = browserSession();
    const acceptance = { action: "accept", token:replacementToken, name: "Test Teammate", password };
    const accepted = await teammate.request("invitations", acceptance);
    assert.equal(accepted.role, roleLabel);
    if (role === "manager") {
      assert.equal(accepted.loginPath, undefined);
      assert.equal(accepted.session.role, "manager");
      assert.equal(accepted.session.email, inviteEmail);
      assert.equal(await teammate.request("route-access?path=/dashboard"), null);
      const joined = await teammate.request("bootstrap");
      assert.equal(joined.session.userId, accepted.session.userId);
      assert.equal(joined.session.role, "manager");
      assert.equal(joined.data.organization.id, workspace.orgId);
      assert.equal(await teammate.request("settings/accounts", undefined, 404), null);
    } else {
      assert.equal(accepted.loginPath, "/login");
    }
    await teammate.request("invitations", acceptance, 410);
    const teammateLogin = await teammate.request("auth", { action: "login", email: inviteEmail, password });
    assert.equal(teammateLogin.session.role, role);
    const teammateWorkspace = await teammate.request("bootstrap");
    assert.equal(teammateWorkspace.session.role, role);
    assert.equal(teammateWorkspace.data.organization.id, workspace.orgId);
    await teammate.request("invitations", { action:"replace", invitationId:history[0].id }, 403);
    await teammate.request("settings/role", {role:"super_admin"}, 403, "PUT");
    const currentInvites = (await request("settings/accounts")).invitations.filter((invite)=>invite.email===inviteEmail);
    assert.deepEqual(currentInvites.map((invite)=>invite.status).sort(),["accepted","replaced"]);

    const teammateId = teammateWorkspace.session.userId;
    assert.equal(await changeAccess({action:"staff",org:workspace.orgId,target:teammateId,enabled:"false"}),303);
    await teammate.request("bootstrap", undefined, 401);
    await teammate.request("auth", {action:"login",email:inviteEmail,password},401);
    assert.equal(await changeAccess({action:"staff",org:workspace.orgId,target:teammateId,enabled:"true"}),303);
    await teammate.request("auth", {action:"login",email:inviteEmail,password});
    assert.equal(await changeAccess({action:"organization",org:workspace.orgId,enabled:"false"}),303);
    await request("bootstrap", undefined, 401);
    await teammate.request("bootstrap", undefined, 401);
    await request("auth", {action:"login",email,password},403);
    assert.equal(await changeAccess({action:"organization",org:workspace.orgId,enabled:"true"}),303);
    await request("auth", {action:"login",email,password});

    await teammate.request("auth", {action:"login", email:inviteEmail, password, role:role === "manager" ? "admin" : "agent"});
    const route = (path) => "route-access?" + new URLSearchParams({path});
    for (const path of ["/settings", "/admin/accounts", "/settings/team", "/settings/telephony", "/settings/billing"]) {
      assert.equal(await request(route(path)), null, "Organization Admin " + path);
    }
    for (const path of ["/crm/contacts", "/crm/leads", "/catalog", "/settings", "/settings/security", "/settings/notifications"]) {
      assert.equal(await teammate.request(route(path)), null, role + " " + path);
    }
    for (const path of ["/admin/accounts", "/settings/team", "/settings/telephony", "/settings/billing", "/onboarding"]) {
      assert.deepEqual(await teammate.request(route(path)), {redirect:"/dashboard"}, role + " " + path);
    }
    assert.deepEqual(await teammate.request(route("/dashboard")), role === "agent" ? {redirect:"/dashboard/agent"} : null);
    assert.deepEqual(await request(route("/platform"), undefined, 404), {notFound:true});

    if (role === "manager") {
      for(const page of ["/admin","/admin/phone-numbers","/agents/voice","/automation","/channels","/settings/crm","/apps"]) {
        assert.deepEqual(await teammate.request(route(page)),{redirect:"/dashboard"});
        assert.equal(await request(route(page)),null);
      }
      const action=(name,payload,status=200)=>teammate.request("workspace/actions",{action:name,payload},status);
      for(const name of ["saveCrmSettingsAction","saveAiBotConfigAction","saveIvrFlowAction","createWorkflowAction","bulkImportCsvAction"])
        await action(name,{},403);
      await teammate.request("agents/config",{},403);
      await teammate.request("workflows/execute",{},403);
      await teammate.request("agents/actions");
      const memberEmail="direct-"+email;
      const {rows:[member]}=await db.query(`WITH a AS (INSERT INTO accounts(email,password_hash)
        VALUES($1,'fixture-only') RETURNING id,email) INSERT INTO users(org_id,id,email,role,full_name)
        SELECT $2,id,email,'agent','Direct report' FROM a RETURNING id`,[memberEmail,workspace.orgId]);
      const assignment={action:"assign-manager",agentId:member.id,managerId:teammateId};
      await teammate.request("settings/accounts",assignment,403,"PATCH");
      await request("settings/accounts",{...assignment,managerId:signIn.session.userId},404,"PATCH");
      const lead=data.leads[0];
      await request("workspace/actions",{action:"bulkAssignLeadsAction",payload:{lead_ids:[lead.id],agent_id:member.id}});
      const before=(await teammate.request("bootstrap")).data;
      assert.deepEqual(before.agents.map(a=>a.id),[teammateId]);
      assert.equal("wallet_balance" in before.organization,false);
      assert.ok(!before.leads.length && !before.contacts.length);
      await action("moveLeadStageAction",{lead_id:lead.id,stage_id:data.leadStages[0].id},403);
      await request("settings/accounts",assignment,200,"PATCH");
      const after=(await teammate.request("bootstrap")).data;
      assert.equal(after.agents.length,2);
      assert.equal(after.leads[0].id,lead.id);
      assert.deepEqual(after.contacts.map(c=>c.id),[lead.contact_id]);
      await action("bulkAssignLeadsAction",{lead_ids:[lead.id],agent_id:signIn.session.userId},403);
      const task=await action("createTaskAction",{assigned_to:member.id,lead_id:lead.id,contact_id:lead.contact_id,
        title:"Follow up",due_at:new Date().toISOString()});
      assert.ok(task.success);
      assert.equal((await teammate.request("bootstrap")).data.tasks[0].id,task.data.id);
      await request("settings/accounts",{...assignment,managerId:null},200,"PATCH");
      const removed=(await teammate.request("bootstrap")).data;
      assert.ok(!removed.tasks.length && !removed.contacts.length && !removed.leads.length);
      await action("updateTaskStatusAction",{task_id:task.data.id,status:"completed"},403);
      console.log("Manager assignment, team records, revocation and admin-only restrictions passed.");
    }
    if (role === "agent") {
      const adminAction = (action, payload) => request("workspace/actions", {action,payload});
      const agentAction = (action, payload) => teammate.request("workspace/actions", {action,payload});
      const {id:contactId} = data.contacts.find((contact)=>contact.phone === phone);
      const attempt = await agentAction("sendOmnichannelMessageAction", {
        contact_id:contactId, channel:"whatsapp", content:"Local unconfigured workspace check",
      });
      assert.ok(attempt.success, JSON.stringify(attempt));
      assert.equal(attempt.data.status, "failed");
      assert.equal(attempt.data.provider_msg_id, null);
      const [openStage, closedStage] = data.leadStages;
      const lead = await adminAction("createLeadAction", {
        contact_id:contactId, stage_id:openStage.id, source:"manual", deal_value:2500,
      });
      assert.ok(lead.success, JSON.stringify(lead));
      const leadId = lead.data.id;
      const assignment = await adminAction("bulkAssignLeadsAction", {lead_ids:[leadId],agent_id:teammateId});
      assert.equal(assignment.data.updatedCount, 1);
      const move = await agentAction("moveLeadStageAction", {lead_id:leadId,stage_id:closedStage.id});
      assert.ok(move.success, JSON.stringify(move));
      const followUp = await agentAction("createTaskAction", {
        contact_id:contactId, lead_id:leadId, title:"Follow up on proposal",
        due_at:new Date(Date.now() + 86_400_000).toISOString(),
      });
      assert.ok(followUp.success, JSON.stringify(followUp));
      const product = await adminAction("createProductAction", {
        name:"Workshop package", sku:"WORKSHOP-01", brand:"Sample Workshop", price:2500,
      });
      assert.ok(product.success, JSON.stringify(product));
      const persisted = (await teammate.request("bootstrap")).data;
      assert.equal(persisted.messages.find(({id})=>id===attempt.data.id)?.status, "failed");
      const savedLead = persisted.leads.find(({id})=>id===leadId);
      assert.equal(savedLead.assigned_to, teammateId);
      assert.equal(savedLead.stage_id, closedStage.id);
      const savedTask = persisted.tasks.find(({id})=>id===followUp.data.id);
      assert.equal(savedTask.assigned_to, teammateId);
      assert.equal(savedTask.lead_id, leadId);
      assert.ok(persisted.products.some(({id,brand})=>id===product.data.id && brand==="Sample Workshop"));
    }

    if (index === 0) {
      const organizationAdminEmail = "organization-admin-" + slug + "@example.invalid";
      assert.equal((await platformRequest("invitations", {
        action:"invite-admin",orgId:workspace.orgId,email:organizationAdminEmail,
      }, true)).status, 201);
      const operatorInvites = await platformRequest("platform?tab=invitations&org=" + workspace.orgId);
      assert.equal(operatorInvites.status,200);
      assert.ok(!operatorInvites.data.invitations.some(({email})=>email===fixture.email));
      assert.ok(!operatorInvites.data.invitations.some(({email})=>email===inviteEmail));
      const pendingAdmin = operatorInvites.data.invitations.find(({email})=>email===organizationAdminEmail);
      assert.ok(pendingAdmin);
      const operatorReplacement = {action:"replace",orgId:workspace.orgId,invitationId:pendingAdmin.id};
      assert.equal((await platformRequest("invitations",operatorReplacement,true)).status,201);
      assert.equal((await platformRequest("invitations",operatorReplacement,true)).status,404);

      const recoveryToken = randomBytes(32).toString("base64url");
      await db.query(`INSERT INTO account_password_resets(account_id,token_hash,expires_at)
        SELECT id,$2,now()+interval '30 minutes' FROM accounts WHERE email=$1`,[email,hashToken(recoveryToken)]);
      const newPassword = randomUUID();
      const recovery = {action:"reset",token:recoveryToken,password:newPassword};
      await browserSession().request("auth/password-reset",recovery);
      await browserSession().request("auth/password-reset",recovery,410);
      await request("bootstrap",undefined,401);
      await request("auth",{action:"login",email,password},401);
      await request("auth",{action:"login",email,password:newPassword});
    }
  }
  console.log("Two PostgreSQL workspaces passed customer signup and independent access, saved pipeline stages, channel preferences, CSV totals and import history after sign-out.");
  console.log("Manager and Agent invitation acceptance, expired/pending replacement, suspension and restoration, and one-time password reset passed.");
  console.log("Admin, Manager, and Agent route access passed, along with lead capture, assignment, stage change, follow-up, and branded catalog persistence.");
} finally {
  try {
    for (const { slug, email, inviteEmail } of fixtures) {
      await db.query("DELETE FROM organizations WHERE slug=$1 AND id IN (SELECT org_id FROM users WHERE email=$2)", [slug, email]);
      await db.query("DELETE FROM accounts WHERE email=ANY($1::text[])", [[email, inviteEmail,"direct-"+email]]);
    }
    await db.query("DELETE FROM platform_operators WHERE email=$1",[operatorEmail]);
  } finally {
    await db.end();
  }
}
