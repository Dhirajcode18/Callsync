import type {NextRequest} from "next/server";
import { configured } from "@/lib/db/pool";
import { identity,cookieName } from "@/lib/db/identity";
import { canVisit } from "@/lib/auth/workspace-roles";
import { platformHost } from "@/lib/auth/platform-host";
import { portalClient } from "@/lib/auth/client-portal";
const workspacePaths=/^\/(?:workspace|admin|dashboard|agents|catalog|channels|campaigns|crm|telephony|engage|tickets|automation|apps|reports|settings|onboarding)(?:\/|$)/;

export async function pageAccess(request: NextRequest, path: string) {
  const pathname=path.replace(/\/+$/,"") || "/";
  const host=request.headers.get("host");
  if (["/platform","/platform/login","/platform/reset","/super-admin","/super-admin/login"].includes(pathname)) {
    return platformHost(host) ? null : {notFound:true} as const;
  }
  if (platformHost(host)) return {redirect:"/platform/login"};
  if (!workspacePaths.test(pathname) && !/^\/client(?:\/|$)/.test(pathname)) return null;
  if (pathname==="/client" || pathname.startsWith("/client/")) {
    if (/^\/client\/[^/]+\/login\/?$/.test(pathname)) return null;
    const client=await portalClient(request.cookies.get(cookieName)?.value);
    const slug=pathname.split("/")[2];
    if(slug && encodeURIComponent(client?.slug ?? "")!==slug)
      return {redirect:"/client/"+slug+"/login"};
    return client ? null : {redirect:"/login"};
  }
  if (!configured() && request.cookies.get("businessos_demo")?.value==="1") return null;
  const profile = configured() ? await identity(request.cookies.get(cookieName)?.value || "",request.headers.get("host")) : null;
  if (!profile || profile.is_active===false) {
    return {redirect:"/login?"+new URLSearchParams({next:pathname})};
  }
  if (profile.role==="agent" && pathname.startsWith("/dashboard") && pathname!=="/dashboard/agent")
    return {redirect:"/dashboard/agent"};
  if (pathname === "/onboarding" && !profile.onboarding_pending) return {redirect:"/dashboard"};
  if (!canVisit(profile.role,pathname))
    return {redirect:"/dashboard"};
  return null;
}

