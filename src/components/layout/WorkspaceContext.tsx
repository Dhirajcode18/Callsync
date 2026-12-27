import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";
import { activeDestination, callViews, matchesDestination, settingsSections, visibleDestination } from "@/frontend/workspace-navigation";

export default function WorkspaceContext({ pathname, search, role, children }: {
  pathname: string; search: URLSearchParams; role: UserRole; children: React.ReactNode;
}) {
  const current = activeDestination(pathname, search);
  const settings = settingsSections.some(section => section.items.some(item => item.href === current));
  if (settings) {
    return <div className="mx-auto max-w-[1600px] space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">{role==="manager" ? "View your role and manage notifications and account security." : "Manage your workspace, integrations and preferences."}</p>
      </header>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="flex flex-wrap gap-2 rounded-xl border border-zinc-200/80 bg-white p-2 lg:sticky lg:top-20 lg:block lg:self-start dark:border-zinc-800 dark:bg-zinc-900">
          {settingsSections.map(section => {
            const items = section.items.filter(item => visibleDestination(role, item.href));
            if (!items.length) return null;
            const active = items.some(item => item.href === current);
            return <div key={section.label} className="lg:mb-1">
              <Link to={items[0].href} aria-current={active ? "location" : undefined} className={cn(
                "block rounded-lg px-3 py-2 text-xs font-semibold",
                active ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
              )}>{section.label}</Link>
              {active && items.length > 1 && <div className="mt-1 space-y-1 border-l border-zinc-200 pl-2 lg:ml-3 dark:border-zinc-700">
                {items.map(item => <Link key={item.href} to={item.href} aria-current={item.href === current ? "page" : undefined}
                  className={cn("block rounded-md px-3 py-1.5 text-xs", item.href === current ? "font-semibold text-indigo-600" : "text-zinc-500 hover:text-indigo-600")}>
                  {item.label}
                </Link>)}
              </div>}
            </div>;
          })}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>;
  }
  if (current === "/telephony/logs") {
    return <section className="space-y-5">
      <nav aria-label="Communication records" className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        {callViews.filter(view => visibleDestination(role, view.href)).map(view => {
          const active = matchesDestination(view.href, pathname, search);
          return <Link key={view.href} to={view.href} aria-current={active ? "page" : undefined}
            className={cn("rounded-lg px-3 py-2 text-sm font-medium", active ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200" : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800")}>
            {view.label}
          </Link>;
        })}
      </nav>
      {children}
    </section>;
  }
  return <>{children}</>;
}
