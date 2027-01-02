import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import nextServer from "next/server";
import { POST as admin } from "../src/app/api/platform/password-reset/route";
import { POST as user } from "../src/app/api/auth/password-reset/route";

async function check() {
  Object.assign(process.env, {
    NODE_ENV: "production", DATABASE_URL: "postgres://mock.invalid/test",
    RESEND_API_KEY: "mock", INVITATION_FROM_EMAIL: "help@demo.invalid",
    PLATFORM_ADMIN_HOST: "admin.demo.invalid", WORKSPACE_PUBLIC_URL: "https://app.demo.invalid",
  });
  const pending: Promise<void>[] = [];
  Object.assign(nextServer, { after: (task: () => Promise<void>) => pending.push(task()) });
  const issued = new Map<string, string>();
  Object.assign(globalThis, { businessPool: {
    async query(sql: string, args: string[]) {
      if (sql.includes("INSERT INTO")) {
        issued.set(sql.includes("platform_password_resets") ? "admin" : "user", args[1]);
        return {rowCount: args[0] === "member@demo.test" ? 1 : 0};
      }
      return {rows: []};
    },
  }});
  const sent: {text: string, to: string[], from: string}[] = [];
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://api.resend.com/emails");
    sent.push(JSON.parse(String(init?.body)));
    return Response.json({id:"mock"});
  };
  const post = (endpoint: typeof admin, host: string, body: object) =>
    endpoint(new Request("https://" + host, {method:"POST", body:JSON.stringify(body),
      headers:{host, origin:"https://" + host, "content-type":"application/json"}}));
  for (const [endpoint, role, host, path] of [
    [admin, "admin", "admin.demo.invalid", "/platform/reset#"],
    [user, "user", "app.demo.invalid", "/login/reset#"],
  ] as const) {
    const request = {action:"request", email:"member@demo.test"};
    assert.equal((await post(endpoint, role === "admin" ? "app.demo.invalid" : "admin.demo.invalid", request)).ok, false);
    const response = await post(endpoint, host, request);
    assert.equal(response.status, 202);
    await Promise.all(pending);
    assert.equal(sent.length, 1);
    const message = sent.pop()!;
    assert.deepEqual(message.to, [request.email]);
    assert.equal(message.from, process.env.INVITATION_FROM_EMAIL);
    const link = message.text.match(/https:\/\/\S+/)?.[0] ?? "";
    assert.ok(link.startsWith("https://" + host + path));
    const token = link.split("#")[1];
    assert.match(token, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(createHash("sha256").update(token).digest("hex"), issued.get(role));
    const unknown = await post(endpoint, host, {...request,email:"unknown@demo.test"});
    assert.equal(unknown.status, 202);
    assert.deepEqual(await unknown.json(), await response.json());
    await Promise.all(pending);
    assert.equal(sent.length, 0);
    assert.equal((await post(endpoint, host, {action:"reset", token, password:"a-long-password"})).status, 410);
  }
  console.log("Both recovery routes passed host isolation, email link, unknown account and invalid token checks (mocked).");
}
void check();
