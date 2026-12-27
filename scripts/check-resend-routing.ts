import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import {deliverInvitations, workspaceEmailSettings, workspaceUrl} from "../src/lib/workspace-invitations";

async function check() {
  const token = randomUUID();
  Object.assign(process.env, {
    NODE_ENV: "development",
    RESEND_API_KEY: randomUUID(),
    INVITATION_FROM_EMAIL: "team@example.com",
    RESEND_TEST_RECIPIENT_EMAIL: "tester@example.com",
    WORKSPACE_PUBLIC_URL: "",
    ALLOW_LOCAL_INVITATION_EMAIL: "0",
  });
  const requests: string[] = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(String(init?.body));
    const message = Array.isArray(body) ? body[0] : body;
    assert.equal(message.subject, "Join Example & <Team> on CallSync as Manager");
    assert.ok(message.html.includes("Example &amp; &lt;Team&gt;"));
    assert.ok(message.html.includes("<strong>Manager</strong>"));
    const link = (process.env.WORKSPACE_PUBLIC_URL || "http://127.0.0.1:3000") + "/invite/" + token;
    assert.ok(message.html.includes(`href="${link}"`));
    assert.ok(message.html.includes(">Accept invitation</a>"));
    assert.ok(message.html.includes(`>${link}</a>`));
    assert.ok(message.text.includes(link));
    assert.equal(message.html.includes("computer running CallSync"), !process.env.WORKSPACE_PUBLIC_URL);
    requests.push(String(url));
    if (Array.isArray(body)) {
      assert.equal(body[0].to[0], "manager@example.com");
      return Response.json({data: [{id:"mock"}]});
    }
    assert.equal(body.to[0], "tester@example.com");
    return Response.json({id:"mock"});
  };
  try {
    const invite = async (email:string) => (await deliverInvitations([
      {email,role:"manager",token}
    ], "Example & <Team>"))[0].delivery;
    assert.equal(await invite("manager@example.com"), "test_recipient_only");
    assert.equal(requests.length, 0);
    assert.equal(await invite("tester@example.com"), "sent");
    process.env.ALLOW_LOCAL_INVITATION_EMAIL = "1";
    assert.equal(await invite("manager@example.com"), "sent");
    assert.equal(await invite("fixture@example.invalid"), "failed");
    assert.equal(workspaceEmailSettings(workspaceUrl("/login/reset"))?.testRecipient, "tester@example.com");
    Object.assign(process.env, {NODE_ENV:"production"});
    assert.equal(await invite("manager@example.com"), "unconfigured");
    process.env.WORKSPACE_PUBLIC_URL = "https://app.example.com";
    assert.equal(await invite("manager@example.com"), "sent");
    assert.deepEqual(requests, ["https://api.resend.com/emails","https://api.resend.com/emails/batch","https://api.resend.com/emails/batch"]);
    console.log("Passed restricted and expanded local invitations, reset isolation and production routing (mocked).");
  } finally {
    globalThis.fetch = originalFetch;
  }
}
void check();
