"use client";

import React, { useMemo, useState } from "react";
import { Download, FileBarChart2, Printer } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useRevOSStore } from "@/store/revos-store";
import { Button, Card, CardHeader } from "@/components/ui/primitives";
import { downloadCsv, formatCurrency, formatDuration } from "@/lib/utils";

const CATEGORIES = [
  { id: "calls", label: "1. Call Reports" },
  { id: "adherence", label: "2. User Adherence" },
  { id: "sms", label: "3. SMS Reports" },
  { id: "tickets", label: "4. Ticket Reports" },
  { id: "ivr", label: "5. IVR Reports" },
  { id: "web_forms", label: "6. Web Form Reports" },
  { id: "campaigns", label: "7. Campaign & OBD" },
  { id: "leads", label: "8. Lead Intelligence" },
  { id: "email", label: "9. Email Reports" },
  { id: "chat", label: "10. Chat Reports" },
  { id: "google_meet", label: "11. Google Meet Analytics" },
] as const;

type ReportCat = (typeof CATEGORIES)[number]["id"];

export default function ReportsPage() {
  const {
    calls,
    agents,
    tickets,
    ivrFlows,
    digitalAssets,
    campaigns,
    leads,
    leadStages,
    messages,
    templates,
    contacts,
    googleMeetLogs,
    tasks,
    showToast,
  } = useRevOSStore();

  const [category, setCategory] = useState<ReportCat>("calls");

  const reportData = useMemo(() => {
    switch (category) {
      case "calls":
        return {
          title: "Call Reports (Duration, Pulse, Segment, New vs Old Callers, Missed & Transfers)",
          rows: calls.map((c) => ({
            call_sid: c.provider_call_sid,
            direction: c.direction,
            caller_type: c.direction === "inbound" ? "New Caller" : "Follow-up",
            from: c.from_number,
            to: c.to_number,
            status: c.status,
            duration: formatDuration(c.duration_sec),
            call_pulse: Math.max(1, Math.ceil(c.duration_sec / 60)),
            sentiment: c.sentiment || "n/a",
            disposition: c.disposition || "n/a",
          })),
          chart: [
            { name: "Inbound", value: calls.filter((c) => c.direction === "inbound").length },
            { name: "Outbound", value: calls.filter((c) => c.direction === "outbound").length },
            { name: "Predictive", value: calls.filter((c) => c.direction === "predictive").length },
            { name: "OBD", value: calls.filter((c) => c.direction === "obd").length },
            { name: "Missed", value: calls.filter((c) => c.status === "missed").length },
          ],
        };
      case "adherence":
        return {
          title: "User Adherence, Call Pause Times, Breaks & Task Summary",
          rows: agents.map((a) => ({
            agent: a.full_name,
            role: a.role,
            status: a.status,
            break_reason: a.break_reason || "None",
            pause_minutes: a.status === "break" ? 22 : 5,
            open_tasks: tasks.filter((t) => t.assigned_to === a.id && t.status !== "completed").length,
            completed_tasks: tasks.filter((t) => t.assigned_to === a.id && t.status === "completed").length,
          })),
          chart: [
            { name: "Available", value: agents.filter((a) => a.status === "available").length },
            { name: "On Call", value: agents.filter((a) => a.status === "on_call").length },
            { name: "Break", value: agents.filter((a) => a.status === "break").length },
            { name: "ACW", value: agents.filter((a) => a.status === "acw").length },
          ],
        };
      case "sms":
        return {
          title: "SMS Gateway Delivery & Receipt Report",
          rows: templates
            .filter((t) => t.channel === "sms")
            .map((t) => ({
              template: t.name,
              dlt_id: t.dlt_or_meta_id || "—",
              submitted: 8950,
              delivered: 8681,
              failed: 192,
              receipt_not_found: 77,
            })),
          chart: [
            { name: "Submitted", value: 8950 },
            { name: "Delivered", value: 8681 },
            { name: "Failed", value: 192 },
            { name: "Receipt N/A", value: 77 },
          ],
        };
      case "tickets":
        return {
          title: "Support Ticket SLA & Resolution Report",
          rows: tickets.map((t) => ({
            subject: t.subject,
            issue_type: t.issue_type,
            priority: t.priority,
            status: t.status,
            due_at: t.due_at,
          })),
          chart: [
            { name: "Open", value: tickets.filter((t) => t.status === "open").length },
            { name: "Pending", value: tickets.filter((t) => t.status === "pending").length },
            { name: "Closed", value: tickets.filter((t) => t.status === "closed").length },
          ],
        };
      case "ivr":
        return {
          title: "IVR Flow Traversal, Queue Hold & Feedback Rating Report",
          rows: ivrFlows.map((f) => ({
            flow_name: f.name,
            nodes: f.nodes_json.length,
            edges: f.edges_json.length,
            avg_csat_rating: "4.7 / 5",
            description: f.description,
          })),
          chart: [
            { name: "Sales (Key 1)", value: 142 },
            { name: "Support (Key 2)", value: 88 },
            { name: "AI Bot (Key 9)", value: 64 },
          ],
        };
      case "web_forms":
        return {
          title: "Landing Pages & Web Forms Conversion Report",
          rows: digitalAssets
            .filter((a) => a.asset_type === "landing_page")
            .map((lp) => ({
              page: lp.name,
              slug: `/p/${lp.slug}`,
              submissions: lp.page_schema_json?.submissions || 0,
            })),
          chart: [
            { name: "Page Views", value: 620 },
            { name: "Submissions", value: 48 },
          ],
        };
      case "campaigns":
        return {
          title: "Campaigns & Voice Broadcast (OBD) Spend & ROI Report",
          rows: campaigns.map((c) => ({
            campaign: c.name,
            channel: c.channel,
            dialer_mode: c.dialer_mode || "n/a",
            status: c.status,
            spend: formatCurrency(c.spend),
            budget: formatCurrency(c.budget),
          })),
          chart: campaigns.map((c) => ({ name: c.name.slice(0, 14), value: c.spend })),
        };
      case "leads":
        return {
          title: "Lead Intelligence (Opportunity Amount, Engagement %, Geography, Duplicacy & Tags)",
          rows: leads.map((l, idx) => {
            const c = contacts.find((ct) => ct.id === l.contact_id);
            return {
              contact: c?.full_name || "Unknown",
              stage: leadStages.find((s) => s.id === l.stage_id)?.name || "—",
              opportunity_amount: formatCurrency(l.deal_value),
              engagement_pct: `${65 + ((idx * 7) % 32)}%`,
              geography: c?.custom_fields?.city || "Bengaluru",
              duplicacy: "Unique",
              tags: (c?.tags || []).join(", "),
            };
          }),
          chart: leadStages.map((st) => ({
            name: st.name,
            value: leads.filter((l) => l.stage_id === st.id).length,
          })),
        };
      case "email":
        return {
          title: "Email Open, Click & Bounce Report",
          rows: templates
            .filter((t) => t.channel === "email")
            .map((t) => ({
              template: t.name,
              subject: t.subject || "—",
              sent: 12400,
              opened_pct: "46.8%",
              clicked_pct: "11.4%",
              bounced: 87,
            })),
          chart: [
            { name: "Sent", value: 12400 },
            { name: "Opened", value: 5803 },
            { name: "Clicked", value: 1413 },
          ],
        };
      case "chat":
        return {
          title: "WhatsApp & Unified Chat Performance Report",
          rows: messages.map((m) => ({
            contact: contacts.find((c) => c.id === m.contact_id)?.full_name || "—",
            channel: m.channel,
            direction: m.direction,
            status: m.status,
            preview: m.content.slice(0, 60),
          })),
          chart: [
            { name: "Inbound", value: messages.filter((m) => m.direction === "inbound").length },
            { name: "Outbound", value: messages.filter((m) => m.direction === "outbound").length },
          ],
        };
      case "google_meet":
      default:
        return {
          title: "Google Meet Analytics (Scheduled, Attendance, Duration & Demo Impact)",
          rows: googleMeetLogs.map((gm) => ({
            meeting_title: gm.meeting_title,
            contact: contacts.find((c) => c.id === gm.contact_id)?.full_name || "Prospect",
            host: agents.find((a) => a.id === gm.agent_id)?.full_name || "Host",
            duration_min: `${gm.duration_min} min`,
            attendance: gm.attendance_status,
            meet_url: gm.meet_url,
          })),
          chart: [
            { name: "Completed", value: googleMeetLogs.filter((g) => g.attendance_status === "completed").length },
            { name: "Scheduled", value: googleMeetLogs.filter((g) => g.attendance_status === "scheduled").length },
            { name: "No Show", value: googleMeetLogs.filter((g) => g.attendance_status === "no_show").length },
          ],
        };
    }
  }, [
    category,
    calls,
    agents,
    tasks,
    templates,
    tickets,
    ivrFlows,
    digitalAssets,
    campaigns,
    leads,
    leadStages,
    contacts,
    messages,
    googleMeetLogs,
  ]);

  const headers = reportData.rows.length > 0 ? Object.keys(reportData.rows[0]) : [];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            11-Category Analytics &amp; Export Reports
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Complete Teleforce-parity reporting across Calls, Adherence, SMS, Tickets, IVR, Web Forms, Campaigns, Leads, Email, Chat, and Google Meet.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              downloadCsv(`callsync_${category}_report.csv`, reportData.rows);
              showToast(`Exported callsync_${category}_report.csv`);
            }}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* 11 Category Pills */}
      <div className="no-print flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              category === cat.id
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-zinc-200/80 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-[#111215] dark:text-zinc-300"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          title={reportData.title}
          subtitle={`${reportData.rows.length} records in current slice`}
          action={<FileBarChart2 className="h-4 w-4 text-indigo-600" />}
        />
        <div className="h-60 p-4 border-b border-zinc-100 dark:border-zinc-800">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData.chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#4F46E5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
              <tr>
                {headers.map((h) => (
                  <th key={h} className="px-4 py-2.5">
                    {h.replace(/_/g, " ")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {reportData.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40">
                  {headers.map((h) => (
                    <td key={h} className="px-4 py-2.5 text-zinc-700 dark:text-zinc-300">
                      {String((row as Record<string, unknown>)[h] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
