"use client";

import { useSyncExternalStore } from "react";
import type { UserRole } from "@/types/database";

export interface ClientSession {
  userId: string;
  email: string;
  fullName: string;
  companyName: string;
  role: UserRole;
  mode: "postgres" | "local";
}

interface StoredLocalUser {
  userId: string;
  email: string;
  password: string;
  fullName: string;
  companyName: string;
  role: UserRole;
}

const ACCOUNTS_KEY = "businessos_local_accounts_v1";
const SESSION_KEY = "businessos_session_v1";

const DEFAULT_DEMO_USER: Omit<StoredLocalUser, "password"> = {
  userId: "22222222-2222-2222-2222-222222222201",
  email: "admin@businessos.io",
  fullName: "Arjun Kapoor",
  companyName: "Acme Revenue Corp",
  role: "super_admin",
};

function getStoredAccounts(): StoredLocalUser[] {
  if (typeof window === "undefined") return [];
  try {
    const accounts = JSON.parse(window.localStorage.getItem(ACCOUNTS_KEY) || "[]");
    if (!Array.isArray(accounts)) return [];
    // Demo access uses the separate demo button, without a shared password.
    return accounts.filter((account) => account.email !== DEFAULT_DEMO_USER.email);
  } catch {
    return [];
  }
}
function persistSessionCookiesAndStorage(session: ClientSession, rememberMe = true) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  if (session.mode === "postgres") {
    window.dispatchEvent(new Event("businessos-session-changed"));
    return;
  }
  const maxAge = rememberMe ? 60 * 60 * 24 * 14 : 60 * 60 * 8;
  document.cookie = `businessos_demo=1; path=/; max-age=${maxAge}; SameSite=Lax`;
  document.cookie = `businessos_session=${encodeURIComponent(
    JSON.stringify({
      userId: session.userId,
      email: session.email,
      fullName: session.fullName,
      companyName: session.companyName,
      role: session.role,
    })
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
  window.dispatchEvent(new Event("businessos-session-changed"));
}

let cachedRawSession: string | null | undefined = undefined;
let cachedParsedSession: ClientSession | null = null;

export function getClientSession(): ClientSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (raw) {
      if (raw !== cachedRawSession) {
        cachedRawSession = raw;
        cachedParsedSession = JSON.parse(raw) as ClientSession;
      }
      return cachedParsedSession;
    }

    // Fallback: check cookie if localStorage was cleared
    const cookieMatch = document.cookie
      .split("; ")
      .find((row) => row.startsWith("businessos_session="));
    if (cookieMatch) {
      const cookieVal = decodeURIComponent(cookieMatch.split("=")[1]);
      if (cookieVal !== cachedRawSession) {
        cachedRawSession = cookieVal;
        const parsed = JSON.parse(cookieVal) as ClientSession;
        cachedParsedSession = { ...parsed, mode: "local" };
      }
      return cachedParsedSession;
    }
    cachedRawSession = null;
    cachedParsedSession = null;
    return null;
  } catch {
    return null;
  }
}

function subscribeClientSession(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("businessos-session-changed", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("businessos-session-changed", callback);
    window.removeEventListener("storage", callback);
  };
}

export function syncWorkspaceSession(session: ClientSession) {
  if (session.mode === "postgres" && JSON.stringify(session) !== JSON.stringify(getClientSession())) {
    persistSessionCookiesAndStorage(session);
  }
}

export function useClientSession(): ClientSession | null {
  return useSyncExternalStore(
    subscribeClientSession,
    getClientSession,
    () => null
  );
}

export async function openVoiceTest() {
  const response = await fetch("/api/auth", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "voice-test" }),
  });
  const result = await response.json();
  if (!response.ok || !result.session) throw new Error("Test account unavailable");
  persistSessionCookiesAndStorage(result.session);
  window.location.assign("/agents/voice");
}

export async function signInWithSession(input: {
  email: string;
  password: string;
  rememberMe?: boolean;
  role?: "client";
  organization?: string;
}): Promise<{ ok: true; session: ClientSession; portal?:boolean } | { ok: false; error: string }> {
  const emailNorm = input.email.trim().toLowerCase();
  const response = await fetch("/api/auth", {
    method:"POST", headers:{"Content-Type":"application/json"},
    body: JSON.stringify({...input, action:"login"})
  });
  const result = await response.json();
  if (!response.ok) return {ok:false,error:result.error || "Authentication failed"};
  if (!result.demo) {
    if (!result.portal) persistSessionCookiesAndStorage(result.session, input.rememberMe ?? true);
    else {
      window.localStorage.removeItem(SESSION_KEY);
      window.dispatchEvent(new Event("businessos-session-changed"));
    }
    return {ok:true,...result};
  }

  const accounts = getStoredAccounts();
  const matched = accounts.find((a) => a.email === emailNorm);
  if (!matched) {
    return {
      ok: false,
      error: "No local account found for this email. Use Demo Admin Sign In to explore.",
    };
  }
  if (matched.password !== input.password) {
    return { ok: false, error: "Incorrect password. Please try again." };
  }
  if (input.role==="client")
    return {ok:false,error:"Client sign-in requires a connected workspace."};

  const session: ClientSession = {
    userId: matched.userId,
    email: matched.email,
    fullName: matched.fullName,
    companyName: matched.companyName || "CallSync Workspace",
    role: matched.role,
    mode: "local",
  };
  persistSessionCookiesAndStorage(session, input.rememberMe ?? true);
  return { ok: true, session };
}

export function signInAsDemoAdmin(): ClientSession {
  const session: ClientSession = {
    userId: DEFAULT_DEMO_USER.userId,
    email: DEFAULT_DEMO_USER.email,
    fullName: DEFAULT_DEMO_USER.fullName,
    companyName: DEFAULT_DEMO_USER.companyName,
    role: DEFAULT_DEMO_USER.role,
    mode: "local",
  };
  persistSessionCookiesAndStorage(session, true);
  return session;
}

export async function signOutClientSession(): Promise<void> {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_KEY);
    document.cookie = "businessos_demo=; path=/; max-age=0";
    document.cookie = "businessos_session=; path=/; max-age=0";
    window.dispatchEvent(new Event("businessos-session-changed"));
  }
  const response=await fetch("/api/auth", {method:"DELETE"});
  if(!response.ok)throw new Error("Could not sign out.");
}
