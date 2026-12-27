import { connection, NextResponse } from "next/server";
import { getBackendHealth } from "@/lib/backend-health";

export async function GET() {
  await connection();
  const health = await getBackendHealth();
  return NextResponse.json(health, { status: health.ok ? 200 : 503 });
}
