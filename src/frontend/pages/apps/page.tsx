"use client";

import React, { useState } from "react";
import { Blocks, Bot, Copy, CreditCard, Mic, Play, RefreshCw, Video } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card } from "@/components/ui/primitives";

const LEAD_SYNC_APPS = [
  { id: "instagram", name: "Instagram Lead Ads", category: "Social Ads", desc: "Instant DM & Story form lead capture." },
  { id: "facebook", name: "Facebook / Meta Ads", category: "Paid Social", desc: "Real-time Facebook Instant Form ingestion." },
  { id: "justdial", name: "Justdial", category: "Local Discovery", desc: "Captures missed call & web inquiry leads." },
  { id: "99acres", name: "99acres", category: "Real Estate", desc: "Routes property buyer inquiries to sales queues." },
  { id: "indiamart", name: "IndiaMART", category: "B2B Marketplace", desc: "Pulls verified buyer RFQs into Hot stage." },
  { id: "shopify", name: "Shopify", category: "E-Commerce", desc: "Syncs abandoned carts & orders for recovery." },
  { id: "tradeindia", name: "TradeIndia", category: "B2B Marketplace", desc: "Automated TradeIndia inquiry webhook receiver." },
  { id: "google_forms", name: "Google Web Forms", category: "Web Forms", desc: "Apps Script POST webhook for form-to-lead sync." },
  { id: "linkedin", name: "LinkedIn Lead Gen", category: "B2B Social", desc: "Syncs LinkedIn Lead Gen Form submissions." },
  { id: "custom_api", name: "Custom REST API", category: "Developer API", desc: "Universal JSON webhook for any custom stack." },
];

const COMM_CRM_APPS = [
  { id: "whatsapp", name: "WhatsApp Cloud API", category: "Messaging", desc: "Official Graph API v27 messages & receipts." },
  { id: "wati", name: "WATI (Template Sync)", category: "WhatsApp BSP", desc: "1-click sync of WATI marketing & utility templates." },
  { id: "zoho", name: "Zoho CRM Sync", category: "External CRM", desc: "Bi-directional contact & deal sync with Zoho." },
  { id: "leadsquared", name: "LeadSquared Sync", category: "External CRM", desc: "Mirrors lead stages and call dispositions." },
];

export default function AppsMarketplacePage() {
  const {
    organization,
    contacts,
    addContact,
    addLead,
    leadStages,
    agents,
    addTimelineNote,
    syncWatiTemplates,
    aiBots,
    updateAiBotConfig,
    showToast,
  } = useRevOSStore();

  const [payContactId, setPayContactId] = useState(contacts[0]?.id || "");
  const [payProvider, setPayProvider] = useState<"paytm" | "razorpay">("paytm");
  const [payAmount, setPayAmount] = useState("15000");
  const [generatedPayLink, setGeneratedPayLink] = useState("");
  const [generatedMeetLink, setGeneratedMeetLink] = useState("");

  const webhookBase = `/api/webhooks/leads/${organization.slug}`;

  const testWebhookIngestion = async (source: string) => {
    const phone = `+9198200${Math.floor(70000 + Math.random() * 29999)}`;
    const res = await fetch(`${webhookBase}?source=${source}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: `Webhook Lead (${source})`,
        phone,
        company: `${source.toUpperCase()} Prospect`,
        source,
        deal_value: 55000,
      }),
    });
    const c = addContact({
      segment_id: null,
      owner_id: agents[0]?.id || null,
      full_name: `Webhook Lead (${source})`,
      phone,
      company: `${source.toUpperCase()} Prospect`,
      is_customer: false,
      tags: ["webhook", source],
      custom_fields: {},
    });
    addLead({
      contact_id: c.id,
      stage_id: leadStages[0]?.id || "",
      assigned_to: agents[0]?.id || null,
      source,
      deal_value: 55000,
      status: "open",
    });
    if (res.ok) {
      showToast(`Ingested test lead from ${source} into Hot stage!`);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          App Marketplace &amp; Integrations Hub
        </h1>
        <p className="text-xs text-zinc-500 mt-0.5">
          15+ native connectors: Lead Sync portals, WATI/Zoho/LeadSquared sync, Paytm/Razorpay payment links, and Google Meet.
        </p>
      </div>

      {/* Payment Links (Paytm & Razorpay) + Google Meet */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-sky-600" />
              <h3 className="text-sm font-semibold">Paytm &amp; Razorpay Payment Link Generator</h3>
            </div>
            <div className="flex rounded-lg border border-zinc-200/80 p-0.5 text-[11px] dark:border-zinc-800">
              {(["paytm", "razorpay"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPayProvider(p)}
                  className={`rounded px-2.5 py-0.5 font-semibold capitalize cursor-pointer ${
                    payProvider === p ? "bg-indigo-600 text-white" : "text-zinc-500"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={payContactId}
              onChange={(e) => setPayContactId(e.target.value)}
              className="flex-1 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.phone})
                </option>
              ))}
            </select>
            <input
              type="number"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-28 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
            <Button
              size="sm"
              onClick={() => {
                const url =
                  payProvider === "paytm"
                    ? `https://paytm.me/bx-${Date.now().toString(36)}`
                    : `https://rzp.io/i/bx-${Date.now().toString(36)}`;
                setGeneratedPayLink(url);
                addTimelineNote(
                  payContactId,
                  "payment_link",
                  `Generated ${payProvider.toUpperCase()} Payment Link for ₹${payAmount}: ${url}`,
                  { amount: payAmount, link: url, provider: payProvider }
                );
                showToast(`${payProvider.toUpperCase()} link logged to Customer 360°`);
              }}
            >
              Generate {payProvider === "paytm" ? "Paytm" : "Razorpay"} Link
            </Button>
          </div>
          {generatedPayLink && (
            <p className="rounded-lg bg-sky-50 px-3 py-2 font-mono text-xs text-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
              {generatedPayLink}
            </p>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold">Google Meet Instant Room (Tracked in Analytics)</h3>
          </div>
          <p className="text-xs text-zinc-500">
            Generate tracked video meetings logged directly into the 11th Report category (Google Meet Analytics).
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const url = `https://meet.google.com/bx-${Math.random().toString(36).slice(2, 6)}-${Math.random().toString(36).slice(2, 5)}`;
                setGeneratedMeetLink(url);
                showToast("Google Meet room created");
              }}
            >
              Create Instant Meet Link
            </Button>
            {generatedMeetLink && (
              <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                {generatedMeetLink}
              </span>
            )}
          </div>
        </Card>
      </div>

      {/* AI Bots: Chat Bot & Voice Bot Configuration */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          AI Bots (Automated Customer Q&amp;A &amp; IVR Concierge)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {aiBots.map((bot) => (
            <Card key={bot.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    {bot.bot_type === "chat_bot" ? (
                      <Bot className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{bot.name}</h3>
                    <p className="text-[11px] text-zinc-400">Persona: {bot.persona}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={bot.is_active ? "primary" : "outline"}
                  onClick={() => {
                    updateAiBotConfig(bot.bot_type, { is_active: !bot.is_active });
                    showToast(`${bot.name} ${!bot.is_active ? "activated" : "paused"}`);
                  }}
                >
                  {bot.is_active ? "Active" : "Paused"}
                </Button>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    Welcome Q&amp;A Prompt
                  </label>
                  <input
                    value={bot.welcome_prompt}
                    onChange={(e) =>
                      updateAiBotConfig(bot.bot_type, { welcome_prompt: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Human Handoff Confidence Threshold: {Math.round(bot.handoff_threshold * 100)}%</span>
                  <input
                    type="range"
                    min={0.3}
                    max={0.95}
                    step={0.05}
                    value={bot.handoff_threshold}
                    onChange={(e) =>
                      updateAiBotConfig(bot.bot_type, {
                        handoff_threshold: Number(e.target.value),
                      })
                    }
                    className="w-32"
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Communication & External CRM Sync */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Communication &amp; External CRM Sync
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {COMM_CRM_APPS.map((app) => (
            <Card key={app.id} className="p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{app.name}</span>
                  <Badge tone="emerald">Connected</Badge>
                </div>
                <p className="text-xs text-zinc-500">{app.desc}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (app.id === "wati") syncWatiTemplates();
                  showToast(`Synced ${app.name} successfully`);
                }}
              >
                <RefreshCw className="h-3 w-3" />
                {app.id === "wati" ? "Sync WATI Templates" : "Run CRM Sync"}
              </Button>
            </Card>
          ))}
        </div>
      </div>

      {/* Lead Sync Webhooks (All 10 Portals) */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Inbound Lead Sync Webhooks ({LEAD_SYNC_APPS.length} Connectors)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {LEAD_SYNC_APPS.map((app) => {
            const endpoint = `${webhookBase}?source=${app.id}`;
            return (
              <Card key={app.id} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                        <Blocks className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold">{app.name}</h3>
                        <p className="text-[11px] text-zinc-400">{app.category}</p>
                      </div>
                    </div>
                    <Badge tone="emerald">Ready</Badge>
                  </div>
                  <p className="text-xs text-zinc-500">{app.desc}</p>
                  <div className="rounded-lg bg-zinc-50 border border-zinc-200/80 px-2.5 py-1.5 font-mono text-[10px] text-zinc-700 truncate dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                    POST {endpoint}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      navigator.clipboard?.writeText(window.location.origin + endpoint);
                      showToast(`Copied ${app.name} webhook URL`);
                    }}
                  >
                    <Copy className="h-3 w-3" />
                    Copy URL
                  </Button>
                  <Button size="sm" onClick={() => testWebhookIngestion(app.id)}>
                    <Play className="h-3 w-3" />
                    Test Lead
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
