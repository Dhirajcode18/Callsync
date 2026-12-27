"use client";

import React, { useMemo, useState } from "react";
import {
  Bot,
  CalendarPlus,
  CreditCard,
  FileText,
  LifeBuoy,
  Mail,
  MessageSquare,
  Phone,
  Send,
  User,
  X,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button } from "@/components/ui/primitives";
import { formatCurrency, formatDuration, formatRelativeTime } from "@/lib/utils";

export function Customer360Drawer() {
  const {
    customer360ContactId,
    openCustomer360,
    contacts,
    leads,
    leadStages,
    calls,
    messages,
    tickets,
    timelineNotes,
    agents,
    startSoftphoneCall,
    sendMessage,
    addTimelineNote,
    addTask,
    moveLeadStage,
    showToast,
  } = useRevOSStore();

  const [quickWa, setQuickWa] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [followUpTitle, setFollowUpTitle] = useState("");
  const [payAmount, setPayAmount] = useState("25000");

  const contact = useMemo(
    () => contacts.find((c) => c.id === customer360ContactId) || null,
    [contacts, customer360ContactId]
  );

  const lead = useMemo(
    () => leads.find((l) => l.contact_id === contact?.id) || null,
    [leads, contact]
  );

  const timeline = useMemo(() => {
    if (!contact) return [];
    const callItems = calls
      .filter((c) => c.contact_id === contact.id)
      .map((c) => ({
        id: c.id,
        kind: "call" as const,
        at: c.created_at,
        title: `${c.direction.toUpperCase()} Call (${c.status}) • ${formatDuration(c.duration_sec)}`,
        body: c.ai_summary || c.notes || `Disposition: ${c.disposition || "Logged"}`,
        badge: c.sentiment || "neutral",
      }));

    const msgItems = messages
      .filter((m) => m.contact_id === contact.id)
      .map((m) => ({
        id: m.id,
        kind: "message" as const,
        at: m.created_at,
        title: `${m.channel.toUpperCase()} (${m.direction})`,
        body: m.content,
        badge: m.status,
      }));

    const ticketItems = tickets
      .filter((t) => t.contact_id === contact.id)
      .map((t) => ({
        id: t.id,
        kind: "ticket" as const,
        at: t.created_at,
        title: `Ticket: ${t.subject}`,
        body: `Priority: ${t.priority.toUpperCase()} • Status: ${t.status.toUpperCase()}`,
        badge: t.status,
      }));

    const noteItems = timelineNotes
      .filter((n) => n.contact_id === contact.id)
      .map((n) => ({
        id: n.id,
        kind: n.kind,
        at: n.created_at,
        title:
          n.kind === "payment_link"
            ? "Payment Link Sent"
            : n.kind === "quote"
              ? "Quotation Generated"
              : "Agent Note",
        body: n.content,
        badge: n.kind,
      }));

    return [...callItems, ...msgItems, ...ticketItems, ...noteItems].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
    );
  }, [contact, calls, messages, tickets, timelineNotes]);

  if (!contact) return null;

  const owner = agents.find((a) => a.id === (lead?.assigned_to || contact.owner_id));

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-6xl flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-semibold">
              {contact.full_name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">{contact.full_name}</h2>
                {contact.is_customer && <Badge tone="emerald">Customer</Badge>}
                {lead && <Badge tone="indigo">{formatCurrency(lead.deal_value)}</Badge>}
              </div>
              <p className="text-xs text-slate-500">
                {contact.company || "Independent"} • {contact.phone} • {contact.email || "No email"}
              </p>
            </div>
          </div>
          <button
            onClick={() => openCustomer360(null)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close Customer 360"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3-Column Customer 360 Workspace */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Column: Contact & Lead Fields */}
          <div className="lg:col-span-3 space-y-5 p-5 bg-slate-50/60">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Contact & Lead Details
              </h3>
              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-slate-500">Full Name</dt>
                  <dd className="font-medium text-slate-900">{contact.full_name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-mono text-slate-900">{contact.phone}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Email</dt>
                  <dd className="text-slate-900">{contact.email || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Company</dt>
                  <dd className="text-slate-900">{contact.company || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Owner</dt>
                  <dd className="flex items-center gap-1.5 font-medium text-slate-800 mt-0.5">
                    <User className="h-3.5 w-3.5 text-indigo-600" />
                    {owner?.full_name || "Unassigned"}
                  </dd>
                </div>
                {lead && (
                  <>
                    <div>
                      <dt className="text-slate-500 mb-1">Pipeline Stage</dt>
                      <dd>
                        <select
                          value={lead.stage_id}
                          onChange={(e) => {
                            moveLeadStage(lead.id, e.target.value);
                            showToast("Lead stage updated");
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                        >
                          {leadStages.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Source</dt>
                      <dd className="capitalize font-medium text-slate-800">
                        {lead.source.replace("_", " ")}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Custom Attributes & Tags
              </h4>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {contact.tags.map((tag) => (
                  <Badge key={tag} tone="slate">
                    #{tag}
                  </Badge>
                ))}
              </div>
              <div className="space-y-1 text-xs text-slate-600">
                {Object.entries(contact.custom_fields || {}).map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="capitalize text-slate-500">{k}:</span>
                    <span className="font-medium text-slate-800">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Center Column: Unified Chronological Timeline */}
          <div className="lg:col-span-5 flex flex-col p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Unified Customer Timeline ({timeline.length})
              </h3>
              <Badge tone="indigo">Real-Time Sync</Badge>
            </div>

            <div className="mb-4 flex gap-2">
              <input
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add internal timeline note..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <Button
                size="sm"
                onClick={() => {
                  if (!noteInput.trim()) return;
                  addTimelineNote(contact.id, "note", noteInput.trim());
                  setNoteInput("");
                  showToast("Note added to timeline");
                }}
              >
                Add Note
              </Button>
            </div>

            <div className="space-y-3">
              {timeline.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No interactions recorded yet. Use Quick Actions on the right to start.
                </p>
              ) : (
                timeline.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                        {item.kind === "call" && <Phone className="h-3.5 w-3.5 text-indigo-600" />}
                        {item.kind === "message" && <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />}
                        {item.kind === "ticket" && <LifeBuoy className="h-3.5 w-3.5 text-amber-600" />}
                        {item.kind === "payment_link" && <CreditCard className="h-3.5 w-3.5 text-sky-600" />}
                        {item.kind === "quote" && <FileText className="h-3.5 w-3.5 text-violet-600" />}
                        {item.kind === "note" && <Mail className="h-3.5 w-3.5 text-slate-600" />}
                        <span>{item.title}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(item.at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Quick Actions */}
          <div className="lg:col-span-4 space-y-4 p-5 bg-slate-50/40 overflow-y-auto">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Actions
            </h3>

            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
              onClick={() => startSoftphoneCall(contact.phone, contact.id, contact.full_name)}
            >
              <Phone className="h-4 w-4" />
              Call {contact.phone} via Softphone
            </Button>

            <Button
              variant="outline"
              className="w-full border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100"
              onClick={async () => {
                const res = await fetch("/api/agents/run", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    agentId: "agent-sdr-concierge",
                    objective: `Qualify ${contact.full_name} (${contact.company || "Prospect"}) and send tailored WhatsApp follow-up`,
                    context: { contact_id: contact.id, lead_id: lead?.id },
                  }),
                }).catch(() => null);
                if (res?.ok) {
                  showToast((await res.json()).run.summary);
                }
              }}
            >
              <Bot className="h-4 w-4" />
              Run AI Concierge on Contact
            </Button>

            {/* Quick WhatsApp */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
              <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                Send WhatsApp Message
              </p>
              <textarea
                rows={2}
                value={quickWa}
                onChange={(e) => setQuickWa(e.target.value)}
                placeholder={`Message ${contact.full_name} on WhatsApp...`}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (!quickWa.trim()) return;
                  sendMessage({ contactId: contact.id, channel: "whatsapp", content: quickWa.trim() });
                  setQuickWa("");
                }}
              >
                <Send className="h-3.5 w-3.5" />
                Send WhatsApp
              </Button>
            </div>

            {/* Create Quote & Send Payment Link */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-sky-600" />
                Razorpay Payment Link & Quote
              </p>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    addTimelineNote(
                      contact.id,
                      "payment_link",
                      `Generated Razorpay Payment Link for ${formatCurrency(Number(payAmount) || 0)} — https://rzp.io/i/revos-${contact.id.slice(-4)}`,
                      { amount: payAmount }
                    );
                    showToast("Payment link sent & added to timeline");
                  }}
                >
                  Send Payment Link
                </Button>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="w-full justify-start text-indigo-600 hover:bg-indigo-50"
                onClick={() => {
                  addTimelineNote(
                    contact.id,
                    "quote",
                    `Issued CallSync Quotation #QT-${Math.floor(100 + Math.random() * 900)} for ${formatCurrency(lead?.deal_value || 120000)}`
                  );
                  showToast("Quotation logged to timeline");
                }}
              >
                <FileText className="h-3.5 w-3.5" />
                Create Instant Quotation
              </Button>
            </div>

            {/* Schedule Follow-up */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
              <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <CalendarPlus className="h-3.5 w-3.5 text-indigo-600" />
                Schedule Follow-up Task
              </p>
              <input
                value={followUpTitle}
                onChange={(e) => setFollowUpTitle(e.target.value)}
                placeholder={`Call back ${contact.full_name}`}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              />
              <Button
                size="sm"
                className="w-full"
                onClick={() => {
                  addTask({
                    contact_id: contact.id,
                    lead_id: lead?.id || null,
                    assigned_to: lead?.assigned_to || contact.owner_id || null,
                    title: followUpTitle.trim() || `Follow-up with ${contact.full_name}`,
                    task_type: "follow_up",
                    due_at: new Date(Date.now() + 86400000).toISOString(),
                    status: "open",
                  });
                  setFollowUpTitle("");
                  showToast("Follow-up task scheduled");
                }}
              >
                Schedule for Tomorrow
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
