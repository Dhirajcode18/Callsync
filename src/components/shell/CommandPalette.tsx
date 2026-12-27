"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "@/frontend/navigation";
import {
  Briefcase,
  LifeBuoy,
  Megaphone,
  PhoneCall,
  Plus,
  Search,
  Settings2,
  User,
  Workflow,
  X,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { formatCurrency } from "@/lib/utils";
import { useClientSession } from "@/lib/auth/client-session";
import { canVisit } from "@/lib/auth/workspace-roles";

const ADMIN_ROUTES = [
  { href: "/settings", label: "Settings", desc: "Choose your workspace role" },
  { href: "/admin", label: "Admin Control Center", desc: "Unified telephony, CRM & RBAC hub" },
  { href: "/onboarding", label: "5-Step Workspace Onboarding", desc: "Setup workspace, pipeline, team, channels & webhook" },
  { href: "/catalog", label: "Product Catalog & Quotations", desc: "Products, filters & Quote Header/Footer" },
  { href: "/channels", label: "Channels Hub & Logs", desc: "WhatsApp, SMS, Email templates & unsubscribes" },
  { href: "/campaigns", label: "Campaigns & Paid Ads", desc: "Dialers, OBD, messaging blasts & ad metrics" },
  { href: "/settings/telephony", label: "Phone, DIDs, IVR & Business Hours", desc: "Telephony routing, greetings & blocklist" },
  { href: "/settings/crm", label: "CRM & Lead Deduplication Rules", desc: "Date format, duplicate guard & hot-lead routing" },
  { href: "/settings/team", label: "Users, Roles & ACD Queues", desc: "User profiles, Sticky Agent & hold music" },
  { href: "/settings/catalog", label: "Pipeline Stages, Sources & Master Lists", desc: "Stages, sources, 7 master lists & imports" },
];

export function CommandPalette() {
  const role = useClientSession()?.role || "agent";
  const router = useRouter();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    contacts,
    leads,
    leadStages,
    tickets,
    campaigns,
    openCustomer360,
    startSoftphoneCall,
  } = useRevOSStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === "Escape" && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const q = query.trim().toLowerCase();

  const matchedContacts = useMemo(() => {
    if (!q) return contacts.slice(0, 4);
    return contacts
      .filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.company || "").toLowerCase().includes(q) ||
          (c.email || "").toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [contacts, q]);

  const matchedLeads = useMemo(() => {
    return leads
      .filter((l) => {
        const c = contacts.find((ct) => ct.id === l.contact_id);
        if (!q) return true;
        return (
          c?.full_name.toLowerCase().includes(q) ||
          c?.company?.toLowerCase().includes(q) ||
          l.source.toLowerCase().includes(q)
        );
      })
      .slice(0, 4);
  }, [leads, contacts, q]);

  const matchedTickets = useMemo(() => {
    if (!q) return tickets.slice(0, 3);
    return tickets
      .filter(
        (t) =>
          t.subject.toLowerCase().includes(q) ||
          t.issue_type.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [tickets, q]);

  const matchedCampaigns = useMemo(() => {
    if (!q) return campaigns.slice(0, 3);
    return campaigns
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.channel.toLowerCase().includes(q) ||
          c.status.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [campaigns, q]);

  const matchedAdmin = useMemo(() => {
    const routes = ADMIN_ROUTES.filter(item => canVisit(role,item.href));
    if (!q) return routes.slice(0, 3);
    return routes.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.desc.toLowerCase().includes(q) ||
        a.href.toLowerCase().includes(q)
    );
  }, [q,role]);

  if (!commandPaletteOpen) return null;

  const navigate = (href: string) => {
    setCommandPaletteOpen(false);
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 pt-20 p-4 backdrop-blur-[1px]"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search leads, contacts, phone numbers, tickets, or quick actions..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={() => setCommandPaletteOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
          {/* Quick Actions */}
          <div className="p-3">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => navigate("/crm/leads")}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-indigo-600" />
                Open Leads Pipeline (Kanban)
              </button>
              <button
                onClick={() => navigate("/engage/inbox")}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
                Open WhatsApp Team Inbox
              </button>
              {canVisit(role,"/settings/telephony") && <button
                onClick={() => navigate("/settings/telephony")}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                <PhoneCall className="h-3.5 w-3.5 text-sky-600" />
                Configure IVR & DID Routing
              </button>}
              {canVisit(role,"/automation") && <button
                onClick={() => navigate("/automation")}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                <Workflow className="h-3.5 w-3.5 text-violet-600" />
                No-Code Workflow Builder
              </button>}
            </div>
          </div>

          {/* Contacts */}
          <div className="p-3">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Contacts ({matchedContacts.length})
            </p>
            <div className="space-y-1">
              {matchedContacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-slate-50"
                >
                  <button
                    onClick={() => {
                      setCommandPaletteOpen(false);
                      openCustomer360(c.id);
                    }}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                      <User className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-900">{c.full_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {c.company || "No Company"} • {c.phone}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setCommandPaletteOpen(false);
                      startSoftphoneCall(c.phone, c.id, c.full_name);
                    }}
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                  >
                    Call
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Leads */}
          <div className="p-3">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Pipeline Leads
            </p>
            <div className="space-y-1">
              {matchedLeads.map((l) => {
                const c = contacts.find((ct) => ct.id === l.contact_id);
                const st = leadStages.find((s) => s.id === l.stage_id);
                return (
                  <button
                    key={l.id}
                    onClick={() => {
                      setCommandPaletteOpen(false);
                      openCustomer360(l.contact_id);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-900">
                        {c?.full_name} — {c?.company}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Stage: {st?.name} • Source: {l.source}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {formatCurrency(l.deal_value)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tickets */}
          <div className="p-3">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Support Tickets
            </p>
            <div className="space-y-1">
              {matchedTickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => navigate("/tickets")}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <LifeBuoy className="h-3.5 w-3.5 text-amber-600" />
                    <span className="text-xs font-medium text-slate-800">{t.subject}</span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                    {t.status}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Campaigns */}
          {canVisit(role,"/campaigns") && matchedCampaigns.length > 0 && (
            <div className="p-3">
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Campaigns
              </p>
              <div className="space-y-1">
                {matchedCampaigns.map((cmp) => (
                  <button
                    key={cmp.id}
                    onClick={() => navigate("/campaigns")}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Megaphone className="h-3.5 w-3.5 text-indigo-600" />
                      <span className="text-xs font-medium text-slate-800">{cmp.name}</span>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                      {cmp.channel} • {cmp.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Admin Settings Pages */}
          {matchedAdmin.length > 0 && (
            <div className="p-3">
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Admin Settings &amp; Controls
              </p>
              <div className="space-y-1">
                {matchedAdmin.map((item) => (
                  <button
                    key={item.href}
                    onClick={() => navigate(item.href)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Settings2 className="h-3.5 w-3.5 text-indigo-600" />
                      <div>
                        <p className="text-xs font-medium text-slate-800">{item.label}</p>
                        <p className="text-[10px] text-slate-400">{item.desc}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">{item.href}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
