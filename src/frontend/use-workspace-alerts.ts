import { useSyncExternalStore } from "react";
import { useClientSession } from "@/lib/auth/client-session";

const eventName = "businessos-workspace-alerts";
function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useWorkspaceAlerts() {
  const session = useClientSession();
  const key = "businessos-workspace-alerts:" + (session?.userId ?? "demo");
  const enabled = useSyncExternalStore(subscribe, () => window.localStorage.getItem(key) !== "off", () => true);
  return {
    enabled,
    setEnabled(value: boolean) {
      window.localStorage.setItem(key, value ? "on" : "off");
      window.dispatchEvent(new Event(eventName));
    },
  };
}
