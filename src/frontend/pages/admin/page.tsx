"use client";

import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Blocks,
  Bot,
  Database,
  FileSpreadsheet,
  Layers,
  PhoneForwarded,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, KpiCard } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

export default function AdminControlCenterPage() {
  const {
    organization,
    agents,
    userGroups,
    dids,
    ivrFlows,
    leadStages,
    leadSources,
    products,
    masterLists,
    crmAdminSettings,
    importLogs,
    aiBots,
    backendMode,
  } = useRevOSStore();

  const activeUsers = agents.filter((a) => !a.deleted_at && a.is_active).length;

  const pillars = [
    {
      title: "Phone & Telephony Settings",
      href: "/settings/telephony",
      icon: PhoneForwarded,
      tone: "indigo" as const,
      summary: `${dids.length} DIDs • ${ivrFlows.length} IVR Flows • Business Hours & Holidays • Blocklist`,
      items: [
        "DID Configuration (Route Type, Target & Assign Date)",
        "Messages & Voice Greetings Library with Audio Preview",
        "Visual IVR Flow Builder & Multi-Flow Switcher",
        "Sales vs. Support Business Hours (Mon–Sun) & Holidays",
        "Spam / Abuse Blocked Number Registry",
      ],
    },
    {
      title: "CRM & Dialer Settings",
      href: "/settings/crm",
      icon: SlidersHorizontal,
      tone: "emerald" as const,
      summary: `Format: ${crmAdminSettings.date_format} • Dedupe: ${crmAdminSettings.duplicate_lead_rule} • ACW: ${crmAdminSettings.default_acw_sec}s`,
      items: [
        "General CRM (Date Format, Call Retention, Direct WhatsApp)",
        "Lead Deduplication Guard (Block / Merge / Allow + Flag)",
        "Smart Hot-Lead Auto-Routing & History Logging",
        "Hybrid VPN / Mobile Calling & VPA Auto-Answer",
        "Feedback IVR & Queue Show System Controls",
      ],
    },
    {
      title: "Users, Roles & ACD Queues",
      href: "/settings/team",
      icon: UserCog,
      tone: "sky" as const,
      summary: `${activeUsers} Active Users • ${userGroups.length} Queues / User Groups`,
      items: [
        "Users with Username, Password Strength, Mobile, VPA & DID",
        "Active / Inactive / Deleted Status Filter Tabs & Search",
        "1-Click Excel / CSV Roster Export",
        "User Groups & Queues (Parallel, Sequential, Round Robin)",
        "Sticky Agent Modes (Loosely / Strictly / Fully Bind) & Hold Music",
      ],
    },
    {
      title: "Pipeline, Catalog & Master Lists",
      href: "/settings/catalog",
      icon: Layers,
      tone: "amber" as const,
      summary: `${leadStages.length} Stages • ${leadSources.length} Sources • ${products.length} Products • ${masterLists.length} Master Items`,
      items: [
        "Lead Stages (Order, Color, Status Type, User Groups & Tags)",
        "Lead Sources (ROI Target & Custom Follow-Up Rules)",
        "Products, Categories, Manufacturers & Brands + Loyalty",
        "Quotation Header & Footer Letterhead Builder",
        "7 Master Lists + Contact Import & Import History Audit",
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              Admin Control Center
            </h1>
            <Badge tone={backendMode === "postgres" ? "emerald" : "indigo"}>
              {backendMode === "postgres" ? "Postgres Live" : "Local / Demo Safe Mode"}
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Centralized governance for {organization.name} ({organization.slug}) — telephony, CRM rules, RBAC queues, pipeline, and integrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/apps">
            <Button variant="outline" size="sm">
              <Blocks className="h-3.5 w-3.5" />
              Apps, Paytm &amp; AI Bots ({aiBots.filter((b) => b.is_active).length})
            </Button>
          </Link>
          <Link to="/settings/master-lists">
            <Button variant="outline" size="sm">
              <Database className="h-3.5 w-3.5" />
              7 Master Lists
            </Button>
          </Link>
          <Link to="/settings/crm">
            <Button size="sm">
              <Settings2 className="h-3.5 w-3.5" />
              CRM &amp; Dialer Rules
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Tenant Wallet Balance"
          value={formatCurrency(organization.wallet_balance)}
          sub="CPaaS & WhatsApp credits"
          icon={<Wallet className="h-4 w-4" />}
          tone="indigo"
        />
        <KpiCard
          label="Active Team & Queues"
          value={`${activeUsers} / ${userGroups.length}`}
          sub="Users / ACD ring groups"
          icon={<Users className="h-4 w-4" />}
          tone="emerald"
        />
        <KpiCard
          label="Lead Dedupe Rule"
          value={crmAdminSettings.duplicate_lead_rule.toUpperCase()}
          sub={crmAdminSettings.smart_hot_lead_routing ? "Smart Hot-Lead Routing ON" : "Manual Routing"}
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="amber"
        />
        <KpiCard
          label="CSV Imports Logged"
          value={importLogs.length}
          sub="Full import audit trail"
          icon={<FileSpreadsheet className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <Card key={pillar.href} className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                        {pillar.title}
                      </h2>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{pillar.summary}</p>
                    </div>
                  </div>
                  <Badge tone={pillar.tone}>Configured</Badge>
                </div>

                <ul className="space-y-1.5 border-t border-zinc-100 pt-3 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                  {pillar.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-1 flex justify-end">
                <Link to={pillar.href}>
                  <Button size="sm" variant="outline">
                    Open Module
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">AI Chat Bot, Voice Bot &amp; Connector Governance</h3>
            <p className="text-xs text-zinc-500">
              Configure automated customer Q&amp;A bots, IndiaMART/Justdial/99acres/Meta webhooks, and Paytm payment links.
            </p>
          </div>
        </div>
        <Link to="/apps">
          <Button size="sm">
            Configure Bots &amp; Webhooks
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </Card>
    </div>
  );
}
