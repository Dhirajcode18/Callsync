import { canVisit } from "@/lib/auth/workspace-roles";
import type { UserRole } from "@/types/database";

type Destination = { label: string; href: string };
type Module = { id: string; label: string; items: Destination[] };

export const settingsSections = [
  { label: "Workspace", items: [{ label: "Workspace profile & role", href: "/settings" }, { label: "Administration", href: "/admin" }] },
  { label: "Team & Permissions", items: [{ label: "Accounts & invitations", href: "/admin/accounts" }, { label: "Users & queues", href: "/settings/team" }] },
  { label: "Telephony", items: [{ label: "Routing & IVR", href: "/settings/telephony" }, { label: "Phone numbers", href: "/admin/phone-numbers" }] },
  { label: "AI Configuration", items: [{ label: "AI service access", href: "/settings/ai" }] },
  { label: "Communication Channels", items: [{ label: "Channel settings", href: "/channels?view=settings" }] },
  { label: "CRM Configuration", items: [{ label: "CRM rules", href: "/settings/crm" }, { label: "Pipeline & lead sources", href: "/settings/catalog" }, { label: "Master lists", href: "/settings/master-lists" }] },
  { label: "Integrations", items: [{ label: "Connected apps", href: "/apps?view=integrations" }] },
  { label: "API & Webhooks", items: [{ label: "Lead webhooks", href: "/apps?view=webhooks" }] },
  { label: "Notifications", items: [{ label: "Workspace alerts", href: "/settings/notifications" }] },
  { label: "Billing & Usage", items: [{ label: "Workspace wallet", href: "/settings/billing" }] },
  { label: "Security & Compliance", items: [{ label: "Account security", href: "/settings/security" }] },
] satisfies {label: string; items: Destination[]}[];

export const workspaceModules: Module[] = [
  { id: "overview", label: "Overview", items: [{ label: "Overview", href: "/dashboard" }] },
  { id: "ai", label: "AI Agents", items: [
    { label: "All Agents", href: "/agents" }, { label: "Agent Studio", href: "/agents/voice" },
    { label: "Knowledge Base", href: "/agents/voice?view=knowledge" }, { label: "Agent Performance", href: "/agents?view=performance" },
  ] },
  { id: "crm", label: "CRM", items: [
    { label: "Contacts", href: "/crm/contacts" }, { label: "Deals & Pipeline", href: "/crm/leads" },
    { label: "Appointments", href: "/crm/appointments" }, { label: "Segments", href: "/crm/segments" },
    { label: "Products & Quotes", href: "/catalog" },
  ] },
  { id: "communications", label: "Communications", items: [
    { label: "Unified Inbox", href: "/engage/inbox" }, { label: "Calls", href: "/telephony/logs" },
    { label: "Support Tickets", href: "/tickets" },
  ] },
  { id: "marketing", label: "Marketing", items: [
    { label: "Campaigns", href: "/campaigns" }, { label: "Social Media", href: "/engage/assets?view=social" },
    { label: "Landing Pages", href: "/engage/assets?view=landing" },
  ] },
  { id: "automations", label: "Automations", items: [
    { label: "Workflows", href: "/automation" }, { label: "Templates", href: "/channels?view=templates" },
    { label: "Execution History", href: "/automation?view=history" },
  ] },
  { id: "analytics", label: "Analytics", items: [
    { label: "Business Analytics", href: "/reports" }, { label: "Sales Reports", href: "/reports?view=sales" },
    { label: "Communication Reports", href: "/reports?view=communications" },
    { label: "AI Analytics", href: "/agents/history?view=usage" },
  ] },
];

export const callViews = [
  { label: "Phone calls", href: "/telephony/logs" },
  { label: "AI sessions", href: "/agents/history" },
  { label: "Message delivery", href: "/channels?view=delivery" },
];

export function matchesDestination(destination: string, pathname: string, search: URLSearchParams) {
  const [path, query] = destination.split("?");
  if (pathname !== path) return false;
  return (new URLSearchParams(query).get("view") || "") === (search.get("view") || "");
}

export function activeDestination(pathname: string, search: URLSearchParams) {
  if (pathname === "/dashboard/agent" || pathname === "/workspace") return "/dashboard";
  if (pathname === "/agents/history" && search.get("view") !== "usage") return "/telephony/logs";
  if (pathname === "/channels" && search.get("view") === "delivery") return "/telephony/logs";
  if (pathname === "/channels" && !search.get("view")) return "/channels?view=settings";
  if (pathname === "/apps" && !["webhooks","integrations"].includes(search.get("view") || "")) return "/apps?view=integrations";
  if (pathname === "/engage/assets" && !search.get("view")) return "/engage/assets?view=social";
  return pathname + (search.has("view") ? "?view=" + search.get("view") : "");
}

export function visibleDestination(role: UserRole, href: string) {
  if (href === "/agents/history?view=usage" && role === "agent") return false;
  return canVisit(role, href.split("?")[0]);
}
