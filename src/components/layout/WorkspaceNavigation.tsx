import { Link } from "react-router-dom";
import { BarChart3, Bot, ChevronDown, Inbox, LayoutDashboard, Megaphone, Settings2, Users, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";
import { activeDestination, settingsSections, visibleDestination, workspaceModules } from "@/frontend/workspace-navigation";

const icons = { overview: LayoutDashboard, ai: Bot, crm: Users, communications: Inbox, marketing: Megaphone, automations: Workflow, analytics: BarChart3 };

export default function WorkspaceNavigation({ pathname, search, role, collapsed, onNavigate }: {
  pathname: string; search: URLSearchParams; role: UserRole; collapsed: boolean; onNavigate: () => void;
}) {
  const current = activeDestination(pathname, search);
  const settingsActive = settingsSections.some(section => section.items.some(item => item.href === current));
  const row = "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors";
  const selected = "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200";
  const idle = "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800";
  return <nav aria-label="Workspace modules" className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 py-4">
    {!collapsed && <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Workspace</p>}
    <div className="space-y-1">
      {workspaceModules.map(({ id, label, items }) => {
        const destinations = items.filter(item => visibleDestination(role, item.href));
        if (!destinations.length) return null;
        const Icon = icons[id as keyof typeof icons];
        const active = destinations.some(item => item.href === current);
        const expandable = destinations.length > 1;
        const href = id === "overview" && role === "agent" ? "/dashboard/agent" : destinations[0].href;
        return <div key={id}>
          <Link to={href} onClick={onNavigate} aria-label={label} title={collapsed ? label : undefined}
            aria-expanded={expandable && !collapsed ? active : undefined}
            aria-current={active && !expandable ? "page" : undefined}
            className={cn(row, active ? selected : idle, collapsed && "justify-center px-0")}>
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <><span className="flex-1 truncate">{label}</span>
              {expandable && <ChevronDown className={cn("h-3.5 w-3.5 opacity-70", !active && "-rotate-90")} />}</>}
          </Link>
          {active && expandable && !collapsed && <ul className="ml-5 mt-1 space-y-0.5 border-l border-zinc-200 pl-2 dark:border-zinc-700">
            {destinations.map(item => <li key={item.href}>
              <Link to={item.href} onClick={onNavigate} aria-current={current === item.href ? "page" : undefined}
                className={cn("block rounded-md px-3 py-2 text-xs", current === item.href ? selected : idle)}>
                {item.label}
              </Link>
            </li>)}
          </ul>}
        </div>;
      })}
    </div>
    <div className="mt-auto pt-6">
      {!collapsed && <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Administration</p>}
      <Link to="/settings" onClick={onNavigate} aria-label="Settings" aria-current={settingsActive ? "page" : undefined}
        title={collapsed ? "Settings" : undefined} className={cn(row, settingsActive ? selected : idle, collapsed && "justify-center px-0")}>
        <Settings2 className="h-4 w-4 shrink-0" />{!collapsed && "Settings"}
      </Link>
    </div>
  </nav>;
}
