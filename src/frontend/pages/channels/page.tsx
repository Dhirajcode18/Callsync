"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldOff,
  Smartphone,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader, Modal } from "@/components/ui/primitives";
import { formatRelativeTime } from "@/lib/utils";
import type { MessageChannel } from "@/types/revos";
import { channelConfigurationLabels, onboardingChannelNames, type OnboardingChannel } from "@/lib/onboarding-channels";

export default function ConsolidatedChannelsPage() {
  const {
    organization,
    templates,
    messages,
    contacts,
    unsubscribedEmails,
    smsSenderIds,
    smtpAccounts,
    addTemplate,
    addSmsSenderId,
    addSmtpAccount,
    syncWatiTemplates,
    showToast,
  } = useRevOSStore();

  const [tab, setTab] = useState<"whatsapp" | "sms" | "email" | "unsub">("whatsapp");
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<MessageChannel>("whatsapp");
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [dltId, setDltId] = useState("");

  const [newSender, setNewSender] = useState("");
  const [newEntity, setNewEntity] = useState("");
  const [newSmtpEmail, setNewSmtpEmail] = useState("");
  const setupChannels = Object.entries(organization.settings?.onboarding_channels ?? {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Channels Hub: Templates, Delivery Logs &amp; Unsubscribes
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Unified WhatsApp Cloud API / WATI, DLT SMS Sender IDs, Verified SMTP Email, and Suppression Lists.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
            {[
              { id: "whatsapp", label: "WhatsApp" },
              { id: "sms", label: "SMS" },
              { id: "email", label: "Email" },
              { id: "unsub", label: "Unsubscribes" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === t.id
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            New Template
          </Button>
        </div>
      </div>

      {setupChannels.length > 0 && (
        <Card className="space-y-2 p-4 text-xs">
          <h2 className="font-semibold">Channel configuration at workspace setup</h2>
          <ul>
            {setupChannels.map(([channel, status]) => (
              <li key={channel}>{onboardingChannelNames[channel as OnboardingChannel]} · {channelConfigurationLabels[status]}</li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "whatsapp" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">WhatsApp &amp; WATI Template Library</h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                syncWatiTemplates();
                showToast("Synced approved Marketing & Utility templates from WATI");
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync WATI Templates
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {templates
              .filter((t) => t.channel === "whatsapp")
              .map((tpl) => (
                <Card key={tpl.id} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-emerald-600" />
                      <h3 className="text-sm font-semibold">{tpl.name}</h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge tone="indigo">{tpl.subject || "Utility"}</Badge>
                      <Badge tone="emerald">{tpl.approval_status}</Badge>
                    </div>
                  </div>
                  <p className="rounded-lg bg-zinc-50 p-3 text-xs text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                    {tpl.body}
                  </p>
                  <p className="font-mono text-[11px] text-zinc-400">
                    Meta/WATI ID: {tpl.dlt_or_meta_id}
                  </p>
                </Card>
              ))}
          </div>

          <Card className="overflow-hidden">
            <CardHeader title="WhatsApp Delivery Logs (Accepted / Delivered / Read / Failed)" />
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th className="px-4 py-2.5">Contact</th>
                  <th className="px-4 py-2.5">Message</th>
                  <th className="px-4 py-2.5">Delivery Status</th>
                  <th className="px-4 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {messages.slice(0, 8).map((m) => {
                  const c = contacts.find((ct) => ct.id === m.contact_id);
                  return (
                    <tr key={m.id}>
                      <td className="px-4 py-3 font-medium">{c?.full_name || m.contact_id}</td>
                      <td className="px-4 py-3 text-zinc-500 max-w-md truncate">{m.content}</td>
                      <td className="px-4 py-3">
                        <Badge tone={m.status === "failed" ? "rose" : "emerald"}>{m.status}</Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-500">
                        {formatRelativeTime(m.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === "sms" && (
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-sky-600" />
                DLT SMS Sender ID Registry
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newSender.trim()) return;
                  addSmsSenderId({
                    sender_id: newSender.trim().toUpperCase(),
                    entity_id: newEntity.trim() || `PE_${Date.now().toString().slice(-8)}`,
                    route: "Transactional",
                    approval_status: "approved",
                  });
                  setNewSender("");
                  setNewEntity("");
                  showToast("DLT Sender ID registered");
                }}
                className="flex gap-2"
              >
                <input
                  value={newSender}
                  onChange={(e) => setNewSender(e.target.value)}
                  placeholder="6-char Sender ID"
                  className="w-32 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 font-mono text-xs uppercase dark:border-zinc-800 dark:bg-zinc-900"
                />
                <input
                  value={newEntity}
                  onChange={(e) => setNewEntity(e.target.value)}
                  placeholder="DLT Entity ID"
                  className="w-36 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button size="sm" type="submit">
                  Add Sender ID
                </Button>
              </form>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {smsSenderIds.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 p-3 text-xs dark:border-zinc-800"
                >
                  <div>
                    <p className="font-mono font-bold">{s.sender_id}</p>
                    <p className="text-[11px] text-zinc-500">
                      {s.entity_id} • {s.route}
                    </p>
                  </div>
                  <Badge tone={s.approval_status === "approved" ? "emerald" : "amber"}>
                    {s.approval_status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="SMS Delivery Logs (Submit / Delivered / Failed / Receipt Not Found)" />
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th className="px-4 py-2.5">Sender ID</th>
                  <th className="px-4 py-2.5">Recipient</th>
                  <th className="px-4 py-2.5">Template</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {[
                  { sender: "BIZOSS", phone: "+919820010001", tpl: "OTP & Callback Alert", status: "Delivered" },
                  { sender: "ACMEOS", phone: "+919820010002", tpl: "Demo Reminder SMS", status: "Submitted" },
                  { sender: "BIZOSS", phone: "+919820010009", tpl: "OTP & Callback Alert", status: "Receipt Not Found" },
                  { sender: "BOSPRO", phone: "+919820010011", tpl: "Promo Blast", status: "Failed (DND)" },
                ].map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-mono font-semibold">{row.sender}</td>
                    <td className="px-4 py-3 font-mono">{row.phone}</td>
                    <td className="px-4 py-3">{row.tpl}</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          row.status.includes("Delivered")
                            ? "emerald"
                            : row.status.includes("Failed")
                              ? "rose"
                              : "amber"
                        }
                      >
                        {row.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === "email" && (
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Mail className="h-4 w-4 text-indigo-600" />
                Verified SMTP Email Addresses
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newSmtpEmail.trim()) return;
                  addSmtpAccount({
                    email: newSmtpEmail.trim(),
                    host: "smtp.resend.com",
                    port: 587,
                    verified: true,
                    dkim_status: "valid",
                    spf_status: "valid",
                  });
                  setNewSmtpEmail("");
                  showToast("SMTP sender verified");
                }}
                className="flex gap-2"
              >
                <input
                  type="email"
                  value={newSmtpEmail}
                  onChange={(e) => setNewSmtpEmail(e.target.value)}
                  placeholder="sales@yourdomain.com"
                  className="w-56 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button size="sm" type="submit">
                  Verify SMTP Email
                </Button>
              </form>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {smtpAccounts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 p-3 text-xs dark:border-zinc-800"
                >
                  <div>
                    <p className="font-semibold">{a.email}</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      {a.host}:{a.port} • DKIM: {a.dkim_status} • SPF: {a.spf_status}
                    </p>
                  </div>
                  <Badge tone="emerald">
                    <CheckCircle2 className="h-3 w-3" /> Verified
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {templates
              .filter((t) => t.channel === "email")
              .map((tpl) => (
                <Card key={tpl.id} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold">{tpl.name}</h4>
                    <div className="flex gap-1.5">
                      <Badge tone="emerald">Open: 48.2%</Badge>
                      <Badge tone="indigo">Click: 12.6%</Badge>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Subject: {tpl.subject}
                  </p>
                  <p className="rounded-lg bg-zinc-50 p-3 text-xs dark:bg-zinc-900">{tpl.body}</p>
                </Card>
              ))}
          </div>
        </div>
      )}

      {tab === "unsub" && (
        <Card className="overflow-hidden">
          <CardHeader
            title="Unsubscribed Emails Suppression List"
            subtitle="Date + email + suppression reason"
            action={<ShieldOff className="h-4 w-4 text-rose-600" />}
          />
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Email Address</th>
                <th className="px-4 py-2.5">Reason</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {unsubscribedEmails.map((u) => (
                <tr key={u.email}>
                  <td className="px-4 py-3 font-mono">{u.date}</td>
                  <td className="px-4 py-3 font-medium">{u.email}</td>
                  <td className="px-4 py-3 text-zinc-500">{u.reason}</td>
                  <td className="px-4 py-3">
                    <Badge tone="rose">Suppressed</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Messaging Template">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !body.trim()) return;
            addTemplate({
              channel,
              name: name.trim(),
              subject: subject.trim() || null,
              body: body.trim(),
              dlt_or_meta_id: dltId.trim() || `ID_${Date.now().toString().slice(-6)}`,
              approval_status: "approved",
            });
            setName("");
            setBody("");
            setOpen(false);
            showToast("Template created");
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as MessageChannel)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
                <option value="email">Email</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">DLT / Meta ID</label>
              <input
                value={dltId}
                onChange={(e) => setDltId(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Template Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Subject / Category</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Body</label>
            <textarea
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Template</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
