"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Clock, LifeBuoy, Plus } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, KpiCard, Modal } from "@/components/ui/primitives";
import { formatRelativeTime } from "@/lib/utils";
import type { TicketPriority, TicketStatus } from "@/types/revos";

export default function SupportTicketsPage() {
  const { tickets, contacts, agents, addTicket, updateTicketStatus, openCustomer360, showToast } =
    useRevOSStore();

  const [statusFilter, setStatusFilter] = useState<"all" | TicketStatus>("all");
  const [open, setOpen] = useState(false);
  const [contactId, setContactId] = useState(contacts[0]?.id || "");
  const [subject, setSubject] = useState("");
  const [issueType, setIssueType] = useState("telephony");
  const [priority, setPriority] = useState<TicketPriority>("high");

  const filtered = useMemo(() => {
    if (statusFilter === "all") return tickets;
    return tickets.filter((t) => t.status === statusFilter);
  }, [tickets, statusFilter]);

  const counts = useMemo(
    () => ({
      open: tickets.filter((t) => t.status === "open").length,
      pending: tickets.filter((t) => t.status === "pending").length,
      closed: tickets.filter((t) => t.status === "closed").length,
      urgent: tickets.filter((t) => t.priority === "urgent" && t.status !== "closed").length,
    }),
    [tickets]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Support Tickets</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track customer issues with SLA due timers, priority escalation, and Customer 360° history.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          New Ticket
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Open Tickets" value={counts.open} icon={<LifeBuoy className="h-5 w-5" />} tone="indigo" />
        <KpiCard label="Pending Customer" value={counts.pending} icon={<Clock className="h-5 w-5" />} tone="amber" />
        <KpiCard label="Urgent SLA" value={counts.urgent} icon={<AlertTriangle className="h-5 w-5" />} tone="rose" />
        <KpiCard label="Closed Tickets" value={counts.closed} icon={<LifeBuoy className="h-5 w-5" />} tone="emerald" />
      </div>

      <div className="flex gap-2">
        {(["all", "open", "pending", "closed"] as const).map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
              statusFilter === st
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Subject</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Issue Type</th>
                <th className="px-4 py-2.5">Priority</th>
                <th className="px-4 py-2.5">SLA Due</th>
                <th className="px-4 py-2.5">Assignee</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => {
                const contact = contacts.find((c) => c.id === t.contact_id);
                const agent = agents.find((a) => a.id === t.assigned_to);
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{t.subject}</td>
                    <td className="px-4 py-3">
                      {contact ? (
                        <button
                          onClick={() => openCustomer360(contact.id)}
                          className="font-medium text-indigo-600 hover:underline cursor-pointer"
                        >
                          {contact.full_name}
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-600">{t.issue_type}</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          t.priority === "urgent"
                            ? "rose"
                            : t.priority === "high"
                              ? "amber"
                              : t.priority === "medium"
                                ? "indigo"
                                : "slate"
                        }
                      >
                        {t.priority}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {formatRelativeTime(t.due_at)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{agent?.full_name || "Queue"}</td>
                    <td className="px-4 py-3">
                      <select
                        value={t.status}
                        onChange={(e) => {
                          updateTicketStatus(t.id, e.target.value as TicketStatus);
                          showToast("Ticket status updated");
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium capitalize"
                      >
                        <option value="open">Open</option>
                        <option value="pending">Pending</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Support Ticket">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!subject.trim()) return;
            addTicket({
              contact_id: contactId,
              assigned_to: agents[4]?.id || agents[0]?.id || null,
              subject: subject.trim(),
              issue_type: issueType,
              priority,
              status: "open",
              due_at: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
            });
            setSubject("");
            setOpen(false);
            showToast("Support ticket created");
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.company})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Webhook signature verification failing"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Issue Type</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="telephony">Telephony</option>
                <option value="messaging">Messaging</option>
                <option value="billing">Billing</option>
                <option value="integrations">Integrations</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
