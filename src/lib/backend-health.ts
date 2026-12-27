import { createPostgresAdminClient } from "@/lib/db/admin";
import { configured } from "@/lib/db/pool";
import { getRecentJobLogs } from "@/lib/jobs/runner";

export async function getBackendHealth() {
  const hasDatabase = configured();
  const admin = hasDatabase ? createPostgresAdminClient() : null;
  const result = await admin?.from("organizations").select("id").limit(1);
  const dbConnected = Boolean(result && !result.error);
  const dbError = hasDatabase && !dbConnected ? "Database unavailable" : null;

  return {
    ok: !dbError,
    status: dbError ? "unavailable" : "ok",
    database: dbConnected ? "connected" : hasDatabase ? "offline" : "demo_fallback",
    service: "revos-backend",
    databaseMode: hasDatabase ? "postgres" : "demo_fallback",
    dbConnected,
    dbError,
    recentJobs: getRecentJobLogs().slice(0, 10),
    timestamp: new Date().toISOString(),
  };
}
