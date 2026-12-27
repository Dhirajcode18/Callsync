"use client";

import React, { useMemo, useState } from "react";
import { BarChart3, Megaphone, MousePointerClick, Pause, Play, Plus, Target } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, KpiCard, Modal } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";
import type { CampaignChannel } from "@/types/revos";

export default function UnifiedCampaignsAndAdsPage() {
  const { campaigns, segments, templates, addCampaign, updateCampaignStatus, showToast } =
    useRevOSStore();

  const [filter, setFilter] = useState<"all" | "voice" | "messaging" | "ads">("all");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<CampaignChannel>("voice_dialer");
  const [dialerMode, setDialerMode] = useState<"predictive" | "progressive" | "preview">("predictive");
  const [segmentId, setSegmentId] = useState(segments[0]?.id || "");
  const [templateId, setTemplateId] = useState(templates[0]?.id || "");
  const [budget, setBudget] = useState("25000");

  const visibleCampaigns = useMemo(() => {
    if (filter === "all") return campaigns;
    if (filter === "voice") {
      return campaigns.filter(
        (c) => c.channel === "voice_dialer" || c.channel === "voice_broadcast"
      );
    }
    if (filter === "ads") return campaigns.filter((c) => c.channel === "ads");
    return campaigns.filter((c) => ["whatsapp", "sms", "email"].includes(c.channel));
  }, [campaigns, filter]);

  const totalSpend = campaigns.reduce((s, c) => s + c.spend, 0);
  const totalBudget = campaigns.reduce((s, c) => s + c.budget, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Campaigns &amp; Paid Ads Hub
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            One unified workspace for Voice Dialers (Predictive/Progressive/OBD), WhatsApp/SMS/Email blasts, and Meta/Google Ads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
            {(
              [
                { id: "all", label: "All Campaigns" },
                { id: "voice", label: "Dialer & OBD" },
                { id: "messaging", label: "WhatsApp / SMS / Email" },
                { id: "ads", label: "Paid Ads" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  filter === f.id ? "bg-indigo-600 text-white" : "text-zinc-600 dark:text-zinc-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Launch Campaign
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Campaigns"
          value={campaigns.filter((c) => c.status === "running").length}
          sub={`${campaigns.length} total`}
          icon={<Megaphone className="h-4 w-4" />}
          tone="indigo"
        />
        <KpiCard
          label="Total Spend / Budget"
          value={formatCurrency(totalSpend)}
          sub={`Of ${formatCurrency(totalBudget)}`}
          icon={<BarChart3 className="h-4 w-4" />}
          tone="emerald"
        />
        <KpiCard
          label="Ad Clicks (MTD)"
          value="4,890"
          sub="3.44% Avg CTR"
          icon={<MousePointerClick className="h-4 w-4" />}
          tone="sky"
        />
        <KpiCard
          label="Lead Conversions"
          value="192"
          sub="Avg CPL ₹334"
          icon={<Target className="h-4 w-4" />}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleCampaigns.map((cmp) => {
          const seg = segments.find((s) => s.id === cmp.segment_id);
          const pct = cmp.budget > 0 ? Math.min(100, Math.round((cmp.spend / cmp.budget) * 100)) : 0;
          return (
            <Card key={cmp.id} className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <Megaphone className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">{cmp.name}</h3>
                      <p className="text-[11px] uppercase text-zinc-500">
                        {cmp.channel.replace("_", " ")}
                        {cmp.dialer_mode ? ` (${cmp.dialer_mode})` : ""}
                      </p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      cmp.status === "running"
                        ? "emerald"
                        : cmp.status === "paused"
                          ? "amber"
                          : "indigo"
                    }
                  >
                    {cmp.status}
                  </Badge>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Target Segment: <strong>{seg?.name || "All Contacts"}</strong>
                </p>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-500">
                    <span>Spend: {formatCurrency(cmp.spend)}</span>
                    <span>Budget: {formatCurrency(cmp.budget)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full bg-indigo-600" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <span className="text-[11px] text-zinc-400">{pct}% utilized</span>
                {cmp.status === "running" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      updateCampaignStatus(cmp.id, "paused");
                      showToast("Campaign paused");
                    }}
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </Button>
                ) : cmp.status !== "completed" ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      updateCampaignStatus(cmp.id, "running");
                      showToast("Campaign started");
                    }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Run Now
                  </Button>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Multi-Channel Campaign">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addCampaign({
              name: name.trim(),
              channel,
              dialer_mode: channel === "voice_dialer" ? dialerMode : null,
              segment_id: segmentId || null,
              template_id: templateId || null,
              status: "running",
              budget: Number(budget) || 0,
              spend: 0,
              targeting_json: {},
              scheduled_at: new Date().toISOString(),
            });
            setName("");
            setOpen(false);
            showToast("Campaign launched");
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-medium mb-1">Campaign Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., December Renewal Voice Dialer"
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as CampaignChannel)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="voice_dialer">Voice Dialer</option>
                <option value="voice_broadcast">Voice Broadcast (OBD)</option>
                <option value="whatsapp">WhatsApp Blast</option>
                <option value="sms">SMS Campaign</option>
                <option value="email">Email Sequence</option>
                <option value="ads">Paid Ads (Meta/Google)</option>
              </select>
            </div>
            {channel === "voice_dialer" ? (
              <div>
                <label className="block font-medium mb-1">Dialer Mode</label>
                <select
                  value={dialerMode}
                  onChange={(e) =>
                    setDialerMode(e.target.value as "predictive" | "progressive" | "preview")
                  }
                  className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <option value="predictive">Predictive</option>
                  <option value="progressive">Progressive</option>
                  <option value="preview">Preview</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-medium mb-1">Template</label>
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.channel})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Target Segment</label>
              <select
                value={segmentId}
                onChange={(e) => setSegmentId(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {segments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Budget (INR)</label>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Launch Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
