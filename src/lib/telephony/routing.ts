import {
  findDidByPhoneNumber,
  findStickyAgentId,
  getUserGroupById,
  isNumberBlocked,
} from "@/lib/dal/calls";
import { telephonyProvider } from "@/lib/telephony/provider";
import type { DidNumberRow } from "@/types/database";

export interface RoutingDecision {
  orgId: string;
  action: "reject" | "voicemail" | "dial_agent" | "dial_group" | "ivr" | "ai_bot" | "webhook";
  reason: string;
  targetId?: string | null;
  stickyAgentId?: string | null;
  twiml: string;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function isWithinBusinessHours(
  did: Pick<DidNumberRow, "business_hours" | "holidays">,
  now: Date = new Date()
): boolean {
  const isoDay = now.toISOString().slice(0, 10);
  if (Array.isArray(did.holidays) && did.holidays.some((h) => h.date === isoDay)) {
    return false;
  }

  const dayKey = DAY_NAMES[now.getDay()];
  const schedule = did.business_hours?.[dayKey];
  if (!schedule) return true;
  if (!schedule.enabled) return false;

  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return hhmm >= schedule.open && hhmm <= schedule.close;
}

export async function resolveInboundCallRouting(params: {
  from: string;
  to: string;
  now?: Date;
}): Promise<RoutingDecision> {
  const did = await findDidByPhoneNumber(params.to, true);
  if (!did) {
    return {
      orgId: "11111111-1111-1111-1111-111111111111",
      action: "ivr",
      reason: "Default IVR (unmapped DID)",
      twiml: telephonyProvider.buildRoutingTwiml({
        action: "ivr",
        caller: params.from,
        did: params.to,
      }),
    };
  }

  // 1. Blocklist check
  const blocked = await isNumberBlocked(did.org_id, params.from, true);
  if (blocked) {
    return {
      orgId: did.org_id,
      action: "reject",
      reason: "Caller is in org blocked_numbers list",
      twiml: telephonyProvider.buildRoutingTwiml({
        action: "reject",
        caller: params.from,
        did: params.to,
      }),
    };
  }

  // 2. Business hours & holiday check
  if (!isWithinBusinessHours(did, params.now)) {
    return {
      orgId: did.org_id,
      action: "voicemail",
      reason: "Outside configured business hours or holiday",
      twiml: telephonyProvider.buildRoutingTwiml({
        action: "voicemail",
        caller: params.from,
        did: params.to,
      }),
    };
  }

  // 3. Sticky Agent lookup if routing to a user group
  if (did.route_type === "user_group" && did.route_target_id) {
    const group = await getUserGroupById(did.org_id, did.route_target_id, true);
    if (group) {
      const sticky = await findStickyAgentId(did.org_id, params.from, group.sticky_mode, true);
      if (sticky.agentId) {
        return {
          orgId: did.org_id,
          action: "dial_agent",
          reason: `Sticky agent matched (${group.sticky_mode})`,
          targetId: sticky.agentId,
          stickyAgentId: sticky.agentId,
          twiml: telephonyProvider.buildRoutingTwiml({
            action: "dial_agent",
            caller: params.from,
            did: params.to,
            targetId: sticky.agentId,
            ringTimeoutSec: group.ring_timeout_sec,
          }),
        };
      }
      return {
        orgId: did.org_id,
        action: "dial_group",
        reason: `Routed to ACD group (${group.routing_strategy})`,
        targetId: group.id,
        twiml: telephonyProvider.buildRoutingTwiml({
          action: "dial_group",
          caller: params.from,
          did: params.to,
          targetId: group.id,
          ringTimeoutSec: group.ring_timeout_sec,
        }),
      };
    }
  }

  const routeMap: Record<DidNumberRow["route_type"], RoutingDecision["action"]> = {
    ivr: "ivr",
    user_group: "dial_group",
    voicemail: "voicemail",
    missed_call: "webhook",
    webhook: "webhook",
    ai_bot: "ai_bot",
  };

  const action = routeMap[did.route_type] || "ivr";
  return {
    orgId: did.org_id,
    action,
    reason: `DID route_type=${did.route_type}`,
    targetId: did.route_target_id,
    twiml: telephonyProvider.buildRoutingTwiml({
      action,
      caller: params.from,
      did: params.to,
      targetId: did.route_target_id,
    }),
  };
}
