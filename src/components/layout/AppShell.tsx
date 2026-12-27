"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePathname, useRouter, useSearchParams } from "@/frontend/navigation";
import {
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Command,
  LogOut,
  Menu,
  Moon,
  PhoneCall,
  Search,
  Sparkles,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import {
  signOutClientSession,
  useClientSession,
} from "@/lib/auth/client-session";
import { useRevOSStore } from "@/store/revos-store";
import { cn, formatCurrency } from "@/lib/utils";
import { AGENT_STATUS_META, Badge, Button } from "@/components/ui/primitives";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { SoftphoneDock } from "@/components/shell/SoftphoneDock";
import { Customer360Drawer } from "@/components/crm/Customer360Drawer";
import { AgentCopilotDrawer } from "@/components/agents/AgentCopilotDrawer";
import type { AgentStatus } from "@/types/revos";
import WorkspaceNavigation from "./WorkspaceNavigation";
import WorkspaceContext from "./WorkspaceContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const {
    organization,
    backendMode,
    agents,
    currentAgentId,
    sidebarCollapsed,
    darkMode,
    setSidebarCollapsed,
    toggleDarkMode,
    setCommandPaletteOpen,
    setAgentStatus,
    toggleSoftphoneOpen,
    hydrateFromBackend,
    tasks,
    tickets,
    toastMessage,
  } = useRevOSStore();

  const [breakModalOpen, setBreakModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [workspaceState, setWorkspaceState] = useState<"loading" | "ready" | "unavailable">("loading");
  const clientSession = useClientSession();
  const publicDemo = ["/demo/agent/","/platform","/super-admin","/client","/invite/"].some(prefix=>pathname?.startsWith(prefix));
  const workspacePage = !(
    pathname === "/" || publicDemo || ["/login", "/signup", "/pricing", "/customers", "/security", "/p/"].some(
      prefix => pathname?.startsWith(prefix)
    )
  );

  useEffect(() => {
    if (!workspacePage) return;
    const controller = new AbortController();
    function refresh() {
      void hydrateFromBackend(controller.signal).then((ok) => {
        if (!controller.signal.aborted) setWorkspaceState(ok ? "ready" : "unavailable");
      });
    }
    refresh();
    const timer = setInterval(() => { if (!document.hidden) refresh(); }, 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [hydrateFromBackend, clientSession?.userId, workspacePage]);

  const breadcrumbs = useMemo(() => {
    if (!pathname) return ["Dashboard"];
    return pathname
      .split("/")
      .filter(Boolean)
      .map((seg) => seg.replace(/-/g, " "));
  }, [pathname]);

  // Public & Auth routes render cleanly without workspace chrome
  if (!workspacePage) return <>{children}</>;
  if (workspaceState !== "ready" || (clientSession?.mode === "postgres" &&
      (backendMode !== "postgres" || currentAgentId !== clientSession.userId))) {
    return <main className="space-y-2 p-6 text-sm" role="status">
      {workspaceState === "unavailable" ? (
        <><p>Could not load this workspace.</p><Button onClick={() => window.location.reload()}>Try again</Button></>
      ) : <p>Loading your workspace…</p>}
    </main>;
  }

  if (pathname?.startsWith("/onboarding")) return <>{children}</>;

  const currentAgent = agents.find((a) => a.id === currentAgentId) || agents[0];
  const effectiveRole = clientSession?.role || currentAgent.role;
  const canOpenAdmin = effectiveRole === "super_admin" || effectiveRole === "manager";
  const agentDashboard = pathname === "/dashboard/agent" || effectiveRole === "agent";
  const dashboardHref = agentDashboard ? "/dashboard/agent" : "/dashboard";
  const displayName = clientSession?.fullName || currentAgent.full_name;
  const displayOrg = clientSession?.companyName || organization.name;
  const statusMeta = AGENT_STATUS_META[currentAgent.status];
  const overdueCount = tasks.filter((t) => t.status === "overdue").length;
  const urgentTickets = tickets.filter((t) => t.priority === "urgent" && t.status !== "closed").length;

  const handleStatusChange = (nextStatus: AgentStatus) => {
    if (nextStatus === "break") {
      setBreakModalOpen(true);
    } else {
      setAgentStatus(currentAgent.id, nextStatus, null);
    }
  };

  const handleSignOut = async () => {
    await signOutClientSession();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen bg-[#FAFAFA] text-zinc-950 dark:bg-[#0B0C0E] dark:text-zinc-100">
      {mobileNav && <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)}
        className="fixed inset-0 z-40 bg-zinc-950/40 md:hidden" />}
      <aside
        className={cn(
          "no-print top-0 z-50 h-dvh shrink-0 flex-col border-r border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#111215] md:sticky md:flex",
          mobileNav ? "fixed inset-y-0 left-0 flex w-[260px] shadow-xl md:shadow-none" : "hidden",
          sidebarCollapsed ? "md:w-[68px]" : "md:w-[248px]"
        )}
      >
        {/* Workspace Switcher Header */}
        <div className="flex h-14 items-center justify-between border-b border-zinc-200/70 px-3.5 dark:border-zinc-800">
          <Link to={dashboardHref} className="flex items-center gap-2.5 overflow-hidden">
            <img src="/callsync.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
            {(!sidebarCollapsed || mobileNav) && (
              <div className="truncate">
                <p className="text-xs font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  CallSync
                </p>
                <p className="text-[10px] font-medium text-zinc-400 truncate">
                  {displayOrg}
                </p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 md:block"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button type="button" aria-label="Close menu" onClick={() => setMobileNav(false)} className="rounded-md p-2 md:hidden">
            <X className="h-4 w-4" />
          </button>
        </div>

        <WorkspaceNavigation pathname={pathname} search={search} role={effectiveRole}
          collapsed={sidebarCollapsed && !mobileNav} onNavigate={() => setMobileNav(false)} />

        {/* User Profile + Role Badge + Dark Mode + Sign Out */}
        <div className="border-t border-zinc-200/70 p-2.5 space-y-2 dark:border-zinc-800">
          {(!sidebarCollapsed || mobileNav) && (
            <div className="flex items-center justify-between px-2 py-1">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {displayName}
                </p>
                <Badge tone="indigo" className="mt-1">
                  {{ super_admin: "Workspace Admin", manager: "Manager", agent: "Agent" }[effectiveRole]}
                </Badge>
              </div>
              <button
                onClick={toggleDarkMode}
                title="Toggle Obsidian Dark Mode"
                className="rounded-lg border border-zinc-200/80 p-1.5 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
            </div>
          )}
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {(!sidebarCollapsed || mobileNav) && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Attio Hairline Top Bar */}
        <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 bg-white/90 px-2 py-2 backdrop-blur-xs md:px-4 xl:min-h-14 dark:border-zinc-800 dark:bg-[#111215]/90">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button type="button" onClick={() => setMobileNav(true)} aria-label="Open workspace navigation"
              aria-expanded={mobileNav} className="rounded-lg border border-zinc-200 p-2 md:hidden dark:border-zinc-700">
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Dashboard switcher" className="inline-flex items-center rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
              {[
                { label: effectiveRole === "manager" ? "Manager" : "Admin", href: "/dashboard", allowed: canOpenAdmin },
                { label: "Agent", href: "/dashboard/agent", allowed: true },
              ].map(({label,href,allowed}) => {
                const active = pathname?.startsWith("/dashboard") && href === dashboardHref;
                const style = "rounded-md px-3 py-1.5 text-xs font-semibold";
                return allowed ? (
                  <Link key={href} to={href} aria-label={label+" dashboard"} aria-current={active ? "page" : undefined}
                    className={cn(style, active ? "bg-white text-indigo-700 shadow-sm dark:bg-zinc-700 dark:text-indigo-200" : "text-zinc-600 hover:text-indigo-700 dark:text-zinc-300")}>
                    {label}
                  </Link>
                ) : (
                  <span key={href} aria-disabled="true" title="Available to managers and admins" className={cn(style,"text-zinc-400")}>{label}</span>
                );
              })}
            </nav>
            {/* Contextual Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="hidden 2xl:flex items-center gap-1.5 text-xs text-zinc-400 capitalize">
              <span>CallSync</span>
              {breadcrumbs.map((crumb) => (
                <React.Fragment key={crumb}>
                  <span>/</span>
                  <span className="font-medium text-zinc-700 dark:text-zinc-200">{crumb}</span>
                </React.Fragment>
              ))}
            </nav>

            {/* Cmd + K Trigger */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Search leads, contacts, and actions"
              className="flex items-center justify-between rounded-lg border border-zinc-200/80 bg-zinc-50 px-2 py-1.5 text-xs text-zinc-500 hover:border-zinc-300 hover:bg-white xl:w-48 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                <span className="hidden xl:inline">Search workspace</span>
              </span>
              <kbd className="hidden xl:inline-flex items-center gap-0.5 rounded border border-zinc-200/80 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {effectiveRole === "super_admin" && (
              <div className="hidden xl:flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 font-mono text-xs tabular-nums font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                <Wallet className="h-3.5 w-3.5 text-indigo-600" />
                <span>{formatCurrency(organization.wallet_balance)}</span>
              </div>
            )}

            {/* Notifications Popover */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative rounded-lg border border-zinc-200/80 bg-white p-1.5 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {(overdueCount > 0 || urgentTickets > 0) && (
                  <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-zinc-200/80 bg-white p-3 shadow-xl dark:border-zinc-800 dark:bg-[#111215] space-y-2 text-xs">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">Alerts &amp; SLAs</p>
                  <div className="rounded-lg bg-rose-50 px-2.5 py-2 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    {overdueCount} overdue follow-up task(s)
                  </div>
                  <div className="rounded-lg bg-amber-50 px-2.5 py-2 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    {urgentTickets} urgent support ticket(s) open
                  </div>
                </div>
              )}
            </div>

            {effectiveRole==="super_admin" && <button
              onClick={() => setCopilotOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/80 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
            >
              <Bot className="h-3.5 w-3.5" />
              AI Agents
            </button>}

            <button
              onClick={() => toggleSoftphoneOpen(true)}
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5 text-emerald-600" />
              Dialer
            </button>

            {/* Agent Live Status Switcher */}
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 dark:border-zinc-800 dark:bg-zinc-900">
              <span className={cn("h-2 w-2 rounded-full", statusMeta.dot)} />
              <select
                aria-label="Agent live status"
                value={currentAgent.status}
                onChange={(e) => handleStatusChange(e.target.value as AgentStatus)}
                className="bg-transparent text-xs font-semibold text-zinc-800 dark:text-zinc-100 focus:outline-none cursor-pointer"
              >
                <option value="available">Available</option>
                <option value="on_call">On Call</option>
                <option value="break">Break</option>
                <option value="acw">ACW</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 pb-20 sm:p-6 sm:pb-20">
          <WorkspaceContext pathname={pathname} search={search} role={effectiveRole}>{children}</WorkspaceContext>
        </main>
      </div>

      {/* Break Reason Picker Modal */}
      {breakModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-[#111215] space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Select Break Reason
            </h3>
            <p className="text-xs text-zinc-500">
              Your break adherence is tracked in User Adherence Reports.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {["Lunch Break", "Tea / Coffee", "Team Huddle", "Training"].map((reason) => (
                <button
                  key={reason}
                  onClick={() => {
                    setAgentStatus(currentAgent.id, "break", reason);
                    setBreakModalOpen(false);
                  }}
                  className="rounded-lg border border-zinc-200/80 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-800 dark:border-zinc-800 dark:text-zinc-300 cursor-pointer"
                >
                  {reason}
                </button>
              ))}
            </div>
            <button
              onClick={() => setBreakModalOpen(false)}
              className="w-full rounded-lg py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Global Overlays */}
      <CommandPalette />
      <SoftphoneDock />
      <Customer360Drawer />
      {effectiveRole==="super_admin" && <AgentCopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />}

      {toastMessage && (
        <div className="no-print fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0B0C0E] border border-zinc-800 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
