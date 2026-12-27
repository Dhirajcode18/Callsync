import { useState } from "react";
import { useRouter } from "@/frontend/navigation";
import type { InvitationDelivery, InvitationSummary } from "@/lib/workspace-invitations";

const roleLabels = { super_admin: "Organization Admin", manager: "Manager", agent: "Agent", client: "Client" };
const deliveryLabels: Record<InvitationSummary["delivery_status"], string> = {
  unknown: "Email status unavailable",
  pending: "Email submission pending",
  sent: "Submitted to email provider",
  failed: "Email submission failed",
  unconfigured: "Email setup required",
  test_recipient_only: "Email not sent. CallSync is limited to the configured test inbox.",
};

export default function InvitationHistory({ invitations, orgId }: {
  invitations: InvitationSummary[];
  orgId?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<{ email: string; delivery: InvitationDelivery; link: string | null }>();

  async function replace(invitationId: string) {
    setBusy(invitationId);
    setError("");
    setIssued(undefined);
    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "replace", invitationId, orgId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setIssued({
        ...result,
        link: result.link ? new URL(result.link, window.location.origin).href : null,
      });
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not issue a replacement invitation.");
    } finally {
      setBusy("");
    }
  }

  return <section className="space-y-3 rounded-xl border p-4">
    <h2 className="font-semibold">Invitation history</h2>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {issued && <div className="space-y-2 text-sm" role="status">
      <p>Replacement issued for {issued.email}. {deliveryLabels[issued.delivery]}.</p>
      {issued.link && <label className="block">Replacement link
        <input className="mt-1 w-full rounded-lg border bg-transparent p-2" value={issued.link} readOnly
          onFocus={(event) => event.currentTarget.select()} />
      </label>}
    </div>}
    {invitations.length ? <ul className="divide-y">
      {invitations.map((invite) => <li key={invite.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
        <div>
          <p className="font-medium">{invite.email} · {roleLabels[invite.role]}</p>
          <p className="text-xs text-zinc-500">
            <span className="capitalize">{invite.status}</span> · {deliveryLabels[invite.delivery_status]}
          </p>
        </div>
        {(invite.status === "pending" || invite.status === "expired") &&
          <button type="button" onClick={() => replace(invite.id)} disabled={Boolean(busy)}
            className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-50">
            {busy === invite.id ? "Issuing…" : "Issue replacement"}
          </button>}
      </li>)}
    </ul> : <p className="text-sm text-zinc-500">No invitations yet.</p>}
  </section>;
}
