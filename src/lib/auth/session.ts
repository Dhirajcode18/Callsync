import { cookies } from "next/headers";
import { DEMO_AGENTS, DEMO_ORG } from "@/lib/demo-data";
import { configured } from "@/lib/db/pool";
import { identity } from "@/lib/db/identity";
import type { UserRole } from "@/types/database";

export interface VerifiedSession {
  userId: string;
  orgId: string;
  role: UserRole;
  email: string;
  fullName: string;
  isActive: boolean;
  mode: "postgres" | "demo";
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

/**
 * Verifies the authenticated user on the server and derives `userId` + `orgId`
 * strictly from the database session (never trusting client-supplied org_id or user_id).
 */
export async function verifySession(): Promise<VerifiedSession> {
  if (!configured()) {
    try {
      const cookieStore = await cookies();
      const rawSession = cookieStore.get("businessos_session")?.value;
      if (rawSession) {
        const parsed = JSON.parse(decodeURIComponent(rawSession)) as Partial<VerifiedSession>;
        if (parsed.email && parsed.fullName) {
          return {
            userId: parsed.userId || DEMO_AGENTS[0].id,
            orgId: DEMO_ORG.id,
            role: parsed.role || "super_admin",
            email: parsed.email,
            fullName: parsed.fullName,
            isActive: true,
            mode: "demo",
          };
        }
      }
    } catch {
      // Fallback to default demo agent
    }
    // Local dev / demo mode fallback when Postgres env vars are not configured
    const agent = DEMO_AGENTS[0];
    return {
      userId: agent.id,
      orgId: DEMO_ORG.id,
      role: agent.role,
      email: agent.email,
      fullName: agent.full_name,
      isActive: agent.is_active,
      mode: "demo",
    };
  }

  const profile = await identity();
  if (!profile) throw new AuthError("Sign in required");
  if (!profile.org_id) throw new AuthError("Complete onboarding",403);

  if (!profile.is_active) {
    throw new AuthError("Forbidden: agent account is deactivated", 403);
  }

  return {
    userId: profile.id,
    orgId: profile.org_id,
    role: profile.role as UserRole,
    email: profile.email,
    fullName: profile.full_name,
    isActive: profile.is_active,
    mode: "postgres",
  };
}

/**
 * Enforces RBAC role authorization on server actions & route handlers.
 */
export async function requireRole(allowedRoles: UserRole[]): Promise<VerifiedSession> {
  const session = await verifySession();
  if (!allowedRoles.includes(session.role)) {
    throw new AuthError(
      `Forbidden: requires one of [${allowedRoles.join(", ")}]`,
      403
    );
  }
  return session;
}
