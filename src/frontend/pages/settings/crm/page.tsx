"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  PhoneForwarded,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader } from "@/components/ui/primitives";
import type { CrmAdminSettings, DuplicateLeadRule } from "@/types/revos";

export default function CrmAndDialerSettingsPage() {
  const { crmAdminSettings, leadStages, saveCrmAdminSettings, showToast } = useRevOSStore();
  const [form, setForm] = useState<CrmAdminSettings>(crmAdminSettings);

  const toggleField = (key: keyof CrmAdminSettings) => {
    setForm((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveCrmAdminSettings(form);
    showToast("CRM & Dialer Advanced Settings saved");
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            CRM &amp; Agent Dialer Settings
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Configure date format, duplicate lead guard, smart auto-routing, ACW timers, Hybrid VPN/Mobile, VPA Auto-Answer, and Feedback IVR.
          </p>
        </div>
        <Button type="submit">
          <Save className="h-4 w-4" />
          Save All CRM &amp; Dialer Rules
        </Button>
      </div>

      {/* Section 1: General CRM Settings */}
      <Card className="overflow-hidden">
        <CardHeader
          title="General CRM Settings"
          subtitle="Workspace localization, call retention display rules, and direct WhatsApp app bridging"
          action={<SlidersHorizontal className="h-4 w-4 text-indigo-600" />}
        />
        <div className="p-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium mb-1">Date Format Customization</label>
            <select
              value={form.date_format}
              onChange={(e) =>
                setForm({ ...form, date_format: e.target.value as CrmAdminSettings["date_format"] })
              }
              className="w-full rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY (India / UK)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Call History Retention</label>
            <select
              value={form.call_history_retention_days}
              onChange={(e) =>
                setForm({ ...form, call_history_retention_days: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value={90}>90 Days</option>
              <option value={180}>180 Days</option>
              <option value={365}>365 Days (1 Year)</option>
              <option value={1825}>5 Years (Compliance Archive)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => toggleField("mask_customer_phone")}
            className={`rounded-xl border p-3 text-left text-xs cursor-pointer ${
              form.mask_customer_phone
                ? "border-indigo-300 bg-indigo-50/60 dark:border-indigo-800 dark:bg-indigo-950/30"
                : "border-zinc-200/80 dark:border-zinc-800"
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span>Mask Customer Phone</span>
              <Badge tone={form.mask_customer_phone ? "indigo" : "slate"}>
                {form.mask_customer_phone ? "ON" : "OFF"}
              </Badge>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              Hide middle digits (+9198200****1) in agent views.
            </p>
          </button>

          <button
            type="button"
            onClick={() => toggleField("direct_whatsapp_app")}
            className={`rounded-xl border p-3 text-left text-xs cursor-pointer ${
              form.direct_whatsapp_app
                ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30"
                : "border-zinc-200/80 dark:border-zinc-800"
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span>Direct WhatsApp Connection</span>
              <Badge tone={form.direct_whatsapp_app ? "emerald" : "slate"}>
                {form.direct_whatsapp_app ? "ON" : "OFF"}
              </Badge>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              Launch native WhatsApp chat links directly from Customer 360.
            </p>
          </button>
        </div>
      </Card>

      {/* Section 2: Lead Deduplication, Default Stage & Smart Auto-Routing */}
      <Card className="overflow-hidden">
        <CardHeader
          title="Lead Deduplication Guard & Smart Auto-Routing"
          subtitle="Control duplicate handling during webhook/CSV ingestion and high-value auto-assignment"
          action={<ShieldAlert className="h-4 w-4 text-amber-600" />}
        />
        <div className="p-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium mb-1">Duplicate Lead Handling Rule</label>
            <select
              value={form.duplicate_lead_rule}
              onChange={(e) =>
                setForm({ ...form, duplicate_lead_rule: e.target.value as DuplicateLeadRule })
              }
              className="w-full rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="block">Block Duplicate Lead</option>
              <option value="merge">Merge Into Active Lead</option>
              <option value="allow_with_flag">Allow With Duplicate Flag</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Default Lead Stage</label>
            <select
              value={form.default_lead_stage_id}
              onChange={(e) => setForm({ ...form, default_lead_stage_id: e.target.value })}
              className="w-full rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              {leadStages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => toggleField("auto_lead_history_logging")}
            className={`rounded-xl border p-3 text-left text-xs cursor-pointer ${
              form.auto_lead_history_logging
                ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30"
                : "border-zinc-200/80 dark:border-zinc-800"
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span>Automatic Lead History</span>
              <Badge tone={form.auto_lead_history_logging ? "emerald" : "slate"}>
                {form.auto_lead_history_logging ? "ON" : "OFF"}
              </Badge>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              Audit every stage move, assignment, and quote update.
            </p>
          </button>

          <button
            type="button"
            onClick={() => toggleField("smart_hot_lead_routing")}
            className={`rounded-xl border p-3 text-left text-xs cursor-pointer ${
              form.smart_hot_lead_routing
                ? "border-indigo-300 bg-indigo-50/60 dark:border-indigo-800 dark:bg-indigo-950/30"
                : "border-zinc-200/80 dark:border-zinc-800"
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                Smart Hot-Lead Routing
              </span>
              <Badge tone={form.smart_hot_lead_routing ? "indigo" : "slate"}>
                {form.smart_hot_lead_routing ? "ON" : "OFF"}
              </Badge>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              Auto-route deals ≥ ₹1,00,000 to available top performers.
            </p>
          </button>
        </div>
      </Card>

      {/* Section 3: Bulk CRM Batching + Telephony Routing Link (De-duplicated) */}
      <Card className="overflow-hidden">
        <CardHeader
          title="Bulk CRM Execution &amp; Telephony Governance"
          subtitle="Keep CRM batch rules here; manage DID routing, Business Hours, Holidays, User Groups &amp; Sticky Agent cleanly in Telephony &amp; Team Settings"
          action={<PhoneForwarded className="h-4 w-4 text-emerald-600" />}
        />
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">
                Bulk Lead / CSV Action Batch Size
              </label>
              <input
                type="number"
                min={10}
                max={5000}
                value={form.bulk_action_batch_size}
                onChange={(e) =>
                  setForm({ ...form, bulk_action_batch_size: Number(e.target.value) || 250 })
                }
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3 dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <p className="font-semibold">Telephony &amp; Queue Controls</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  DIDs, Business Hours, Holidays, Blocklist, Queue Sound, VPA &amp; Sticky Agent rules live in one place.
                </p>
              </div>
              <div className="flex gap-2">
                <Link to="/settings/telephony">
                  <Button size="sm" variant="outline" type="button">
                    Telephony &amp; IVR <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
                <Link to="/settings/team">
                  <Button size="sm" variant="outline" type="button">
                    Users &amp; Queues <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </form>
  );
}
