import type {UserRole} from "@/types/database";

export const roleNames = {super_admin:"Admin", manager:"Manager", agent:"Agent"};
export const localTestRoles: readonly UserRole[] = ["super_admin", "manager", "agent"];

export function canVisit(role: UserRole, path: string) {
  const inside = (prefix: string) => path === prefix || path.startsWith(prefix + "/");
  if (["/settings/team","/settings/telephony","/settings/billing","/admin/accounts","/onboarding"].some(inside)) return role === "super_admin";
  if (["/settings","/settings/security","/settings/notifications"].includes(path)) return true;
  if (role === "manager") {
    return !["/admin","/settings","/apps","/automation","/channels","/agents","/crm/segments","/engage/assets"].some(inside);
  }
  return role !== "agent" || !["/admin","/settings","/apps","/campaigns","/channels","/reports","/automation","/crm/segments","/engage/assets"].some(inside);
}
