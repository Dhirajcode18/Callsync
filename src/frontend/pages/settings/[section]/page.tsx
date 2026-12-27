import { Link, useParams } from "react-router-dom";
import { useClientSession } from "@/lib/auth/client-session";
import { useRevOSStore } from "@/store/revos-store";
import { useWorkspaceAlerts } from "@/frontend/use-workspace-alerts";
import { formatCurrency } from "@/lib/utils";

export default function SettingsSection() {
  const { section } = useParams();
  const session = useClientSession();
  const workspace = useRevOSStore(state => state.organization);
  const alerts = useWorkspaceAlerts();

  return <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
    {section === "ai" ? <>
      <h2 className="text-lg font-semibold">AI service access</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-4"><dt>Browser voice</dt><dd>{workspace.voice_enabled ? "Enabled" : "Disabled"}</dd></div>
        <div className="flex justify-between gap-4"><dt>Paid AI chat</dt><dd>{workspace.paid_chat_enabled ? "Enabled" : "Disabled"}</dd></div>
      </dl>
      <p className="text-sm text-zinc-500">Service access is managed by your CallSync operator.</p>
      <Link to="/agents/voice" className="text-sm font-medium text-indigo-600">Open Agent Studio</Link>
    </> : section === "notifications" ? <>
      <h2 className="text-lg font-semibold">Workspace alerts</h2>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={alerts.enabled} onChange={event => alerts.setEnabled(event.target.checked)} />
        Show overdue task and urgent ticket badges in this browser
      </label>
    </> : section === "billing" ? <>
      <h2 className="text-lg font-semibold">Workspace wallet</h2>
      <p className="text-3xl font-semibold tabular-nums">{formatCurrency(Number(workspace.wallet_balance))}</p>
      <Link to="/agents/history?view=usage" className="text-sm font-medium text-indigo-600">View recorded AI usage</Link>
    </> : section === "security" ? <>
      <h2 className="text-lg font-semibold">Account security</h2>
      {session && <p className="text-sm text-zinc-500">{session.email}</p>}
      <Link to="/login?recover=1" className="text-sm font-medium text-indigo-600">Request a password reset</Link>
    </> : <h2 className="text-lg font-semibold">Settings section unavailable</h2>}
  </section>;
}
