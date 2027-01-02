import assert from "node:assert/strict";
import nextHeaders from "next/headers";
import { NextRequest } from "next/server";
import { POST } from "../src/app/api/onboarding/route";
import { pageAccess } from "../src/lib/auth/page-access";

async function check() {
  process.env.DATABASE_URL = "postgres://mock.invalid/test";
  const orgId = "19c2211a-7028-49bd-87aa-aa536e80f691";
  const cookies = { get: () => ({ value: "mock-session" }) };
  Object.assign(nextHeaders, { cookies: async () => cookies });
  let pending = true;
  let transactions = 0;
  const statements: string[] = [];
  Object.assign(globalThis, { businessPool: {
    async query() {
      return { rows: [{ id: "owner", org_id: orgId, is_active: true,
        role: "super_admin", onboarding_pending: pending }] };
    },
    async connect() {
      transactions++;
      return {
        async query(sql: string) {
          statements.push(sql.trim().split(/\s+/)[0]);
          return { rows: [{ id: orgId, pending }] };
        },
        release() {},
      };
    },
  } });
  const request = new NextRequest("https://workspace.test/onboarding", {
    headers: { host: "workspace.test", cookie: "bos_token=mock-session" },
  });
  const submit = (expectedOrgId?: string) => POST(new Request("https://workspace.test/api/onboarding", {
    method: "POST", body: JSON.stringify({ expectedOrgId, fullName: "Test Owner",
      phone: "9876543210", stages: [{ name: "New" }] }),
  }));
  assert.equal(await pageAccess(request, "/onboarding"), null);
  for (const id of [undefined, "ae73b958-3f25-48f1-b613-8e6ffd4e6072"]) {
    const response = await submit(id);
    assert.equal(response.status, 409);
    assert.equal((await response.json()).code, "WORKSPACE_CHANGED");
  }
  assert.equal(transactions, 0);
  pending = false;
  assert.deepEqual(await pageAccess(request, "/onboarding/"), { redirect: "/dashboard" });
  assert.equal(await pageAccess(request, "/dashboard"), null);
  const response = await submit(orgId);
  assert.equal(response.status, 409);
  assert.equal((await response.json()).code, "ONBOARDING_COMPLETE");
  assert.deepEqual(statements, ["BEGIN", "SELECT", "ROLLBACK"]);
  console.log("Onboarding route, workspace isolation and stale submission checks passed (mocked).");
}

check().catch(error => { console.error(error); process.exitCode = 1; });
