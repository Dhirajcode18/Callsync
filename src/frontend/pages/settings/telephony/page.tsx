"use client";

import React, { useCallback, useState } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Clock,
  GitBranch,
  PhoneForwarded,
  Play,
  Plus,
  Save,
  ShieldBan,
  Smartphone,
  Trash2,
  Users,
  Volume2,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader, Modal } from "@/components/ui/primitives";
import type { DidRouteType, RoutingStrategy, StickyMode, VoiceGreetingItem } from "@/types/revos";

export default function TelephonySettingsPage() {
  const {
    dids,
    userGroups,
    ivrFlows,
    blockedNumbers,
    agents,
    voiceGreetings,
    departmentHours,
    orgHolidays,
    addDid,
    updateDid,
    addUserGroup,
    updateUserGroupSettings,
    toggleAgentTelephonyFlag,
    addBlockedNumber,
    removeBlockedNumber,
    addIvrFlow,
    deleteIvrFlow,
    saveIvrFlow,
    addVoiceGreeting,
    deleteVoiceGreeting,
    updateDepartmentHours,
    addOrgHoliday,
    removeOrgHoliday,
    showToast,
  } = useRevOSStore();

  const [tab, setTab] = useState<"ivr" | "dids" | "groups" | "greetings" | "hours">("ivr");

  // Multi-IVR Flow selection & create modal
  const [selectedIvrId, setSelectedIvrId] = useState<string>(ivrFlows[0]?.id || "");
  const activeIvr = ivrFlows.find((f) => f.id === selectedIvrId) || ivrFlows[0];
  const [newIvrOpen, setNewIvrOpen] = useState(false);
  const [newIvrName, setNewIvrName] = useState("");
  const [newIvrDesc, setNewIvrDesc] = useState("");

  // React Flow IVR Builder state
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(
    (activeIvr?.nodes_json as unknown as Node[]) || []
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(
    (activeIvr?.edges_json as unknown as Edge[]) || []
  );

  const switchIvrFlow = (flowId: string) => {
    setSelectedIvrId(flowId);
    const nextFlow = ivrFlows.find((f) => f.id === flowId);
    if (nextFlow) {
      setNodes((nextFlow.nodes_json as unknown as Node[]) || []);
      setEdges((nextFlow.edges_json as unknown as Edge[]) || []);
    }
  };

  // Add DID modal
  const [didOpen, setDidOpen] = useState(false);
  const [didCountry, setDidCountry] = useState("+91");
  const [didPhone, setDidPhone] = useState("+918045681099");
  const [didRouteType, setDidRouteType] = useState<DidRouteType>("ivr");
  const [didTargetId, setDidTargetId] = useState<string>("");

  // Department Business Hours & Holidays state
  const [activeDept, setActiveDept] = useState<"sales" | "support">("sales");
  const [holDate, setHolDate] = useState("2026-12-25");
  const [holName, setHolName] = useState("");

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  );

  const addIvrNode = (label: string) => {
    const id = `n-${Date.now().toString(36)}`;
    setNodes((nds) => [
      ...nds,
      {
        id,
        position: { x: 180 + (nds.length % 3) * 140, y: 120 + nds.length * 45 },
        data: { label },
      },
    ]);
  };

  // Blocklist form
  const [blockPhone, setBlockPhone] = useState("");
  const [blockReason, setBlockReason] = useState("");

  // Add Queue modal
  const [grpOpen, setGrpOpen] = useState(false);
  const [grpName, setGrpName] = useState("");
  const [grpExt, setGrpExt] = useState("103");
  const [grpStrategy, setGrpStrategy] = useState<RoutingStrategy>("round_robin");
  const [grpSticky, setGrpSticky] = useState<StickyMode>("loosely_bind");

  // Voice Greeting modal
  const [vgOpen, setVgOpen] = useState(false);
  const [vgName, setVgName] = useState("");
  const [vgCat, setVgCat] = useState<VoiceGreetingItem["category"]>("welcome");
  const [vgScript, setVgScript] = useState("");
  const [vgFileName, setVgFileName] = useState("custom_prompt.mp3");

  const playGreetingBeep = (name: string) => {
    try {
      const ctx = new window.AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close().catch(() => {});
      }, 600);
    } catch {
      // Ignore audio errors in headless envs
    }
    showToast(`Playing voice prompt: ${name}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Telephony Admin: IVR, DIDs, Queues &amp; Greetings
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Configure DID routing, Visual IVR, Queue Sound &amp; Hold Announcements, Feedback IVR, VPA Auto-Answer, and Voice Greetings.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
          {[
            { id: "ivr", label: "Visual IVR", icon: GitBranch },
            { id: "dids", label: "DID Numbers", icon: PhoneForwarded },
            { id: "groups", label: "Queues & VPA/VPN", icon: Users },
            { id: "greetings", label: "Voice Greetings", icon: Volume2 },
            { id: "hours", label: "Hours & Blocklist", icon: Clock },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === t.id
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "ivr" && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/70 px-5 py-3 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-zinc-500">IVR Flow:</span>
              <select
                value={activeIvr?.id || ""}
                onChange={(e) => switchIvrFlow(e.target.value)}
                className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
              >
                {ivrFlows.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="outline" onClick={() => setNewIvrOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New IVR Flow
              </Button>
              {ivrFlows.length > 1 && activeIvr && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    deleteIvrFlow(activeIvr.id);
                    const remaining = ivrFlows.filter((f) => f.id !== activeIvr.id);
                    if (remaining[0]) switchIvrFlow(remaining[0].id);
                    showToast("Deleted IVR flow");
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                </Button>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">{activeIvr?.description}</p>
          </div>
          <CardHeader
            title={`IVR Canvas: ${activeIvr?.name || "Inbound Flow"}`}
            subtitle="Drag nodes, connect ports, and add IVR + Feedback Rating nodes"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => addIvrNode("Play Audio Greeting")}>
                  + Greeting
                </Button>
                <Button size="sm" variant="outline" onClick={() => addIvrNode("Gather DTMF Input")}>
                  + DTMF Menu
                </Button>
                <Button size="sm" variant="outline" onClick={() => addIvrNode("Route to Sales Queue")}>
                  + Queue
                </Button>
                <Button size="sm" variant="outline" onClick={() => addIvrNode("Post-Call Feedback IVR (1-5)")}>
                  + Feedback IVR
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (activeIvr) {
                      saveIvrFlow(
                        activeIvr.id,
                        nodes as unknown as Array<Record<string, unknown>>,
                        edges as unknown as Array<Record<string, unknown>>
                      );
                      showToast("IVR flow saved");
                    }
                  }}
                >
                  <Save className="h-3.5 w-3.5" />
                  Save IVR
                </Button>
              </div>
            }
          />
          <div className="h-[460px] w-full bg-zinc-50 dark:bg-zinc-950">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              fitView
            >
              <MiniMap />
              <Controls />
              <Background gap={16} size={1} />
            </ReactFlow>
          </div>
        </Card>
      )}

      {tab === "dids" && (
        <Card className="overflow-hidden">
          <CardHeader
            title="DID Number Routing Rules"
            subtitle="Map inbound virtual numbers to IVRs, User Groups, Voicemail, Missed Call, Webhooks, or AI Bots"
            action={
              <Button size="sm" onClick={() => setDidOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add DID Number
              </Button>
            }
          />
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-4 py-2.5">DID Number</th>
                <th className="px-4 py-2.5">Country</th>
                <th className="px-4 py-2.5">Route Type</th>
                <th className="px-4 py-2.5">Target Destination</th>
                <th className="px-4 py-2.5">Assign Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {dids.map((did) => (
                <tr key={did.id}>
                  <td className="px-4 py-3 font-mono font-semibold">{did.phone_number}</td>
                  <td className="px-4 py-3">{did.country_code}</td>
                  <td className="px-4 py-3">
                    <select
                      value={did.route_type}
                      onChange={(e) => {
                        updateDid(did.id, { route_type: e.target.value as DidRouteType });
                        showToast(`Updated routing for ${did.phone_number}`);
                      }}
                      className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      <option value="ivr">IVR Flow</option>
                      <option value="user_group">User Group / ACD</option>
                      <option value="ai_bot">Gemini AI Voice Bot</option>
                      <option value="voicemail">Voicemail</option>
                      <option value="missed_call">Missed Call Webhook</option>
                      <option value="webhook">External Webhook</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                    {did.route_type === "ivr" ? (
                      <select
                        value={did.route_target_id || activeIvr?.id || ""}
                        onChange={(e) => updateDid(did.id, { route_target_id: e.target.value })}
                        className="rounded-lg border border-zinc-200/80 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      >
                        {ivrFlows.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    ) : did.route_type === "user_group" ? (
                      <select
                        value={did.route_target_id || userGroups[0]?.id || ""}
                        onChange={(e) => updateDid(did.id, { route_target_id: e.target.value })}
                        className="rounded-lg border border-zinc-200/80 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      >
                        {userGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    ) : did.route_type === "ai_bot" ? (
                      "Gemini Live Concierge"
                    ) : (
                      "Default Handler"
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-zinc-500">
                    {(did.assigned_at || "2026-12-01").slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "groups" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <Button onClick={() => setGrpOpen(true)}>
              <Plus className="h-4 w-4" />
              New User Group / Queue
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {userGroups.map((grp) => (
              <Card key={grp.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">{grp.name}</h3>
                    <p className="text-xs text-zinc-500">
                      Ext #{grp.extension_number} • Sticky: <strong>{grp.sticky_mode}</strong>
                    </p>
                  </div>
                  <Badge tone="indigo">{grp.routing_strategy}</Badge>
                </div>

                <div className="grid grid-cols-4 gap-2 rounded-lg bg-zinc-50 p-3 text-xs dark:bg-zinc-900">
                  <div>
                    <p className="text-zinc-400 text-[10px] uppercase">Ring</p>
                    <p className="font-mono font-semibold">{grp.ring_timeout_sec}s</p>
                  </div>
                  <div>
                    <p className="text-zinc-400 text-[10px] uppercase">ACW</p>
                    <p className="font-mono font-semibold">{grp.acw_timeout_sec}s</p>
                  </div>
                  <div>
                    <p className="text-zinc-400 text-[10px] uppercase">Wrap-Around</p>
                    <p className="font-mono font-semibold">{grp.wrap_around_sec ?? 15}s</p>
                  </div>
                  <div>
                    <p className="text-zinc-400 text-[10px] uppercase">Max Queue</p>
                    <p className="font-mono font-semibold">{grp.max_queue_length ?? 25}</p>
                  </div>
                </div>

                {/* Queue Audio & Feedback IVR Toggles */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { key: "queue_number_sound", label: "Queue Number Sound" },
                    { key: "call_waiting_sound", label: "Call Waiting Sound" },
                    { key: "estimated_hold_time_announce", label: "Estimated Hold Time" },
                    { key: "feedback_ivr_enabled", label: "Post-Call Feedback IVR" },
                  ].map((opt) => {
                    const enabled = Boolean(grp[opt.key as keyof typeof grp]);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          updateUserGroupSettings(grp.id, { [opt.key]: !enabled });
                          showToast(`${opt.label} ${!enabled ? "enabled" : "disabled"}`);
                        }}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer ${
                          enabled
                            ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "border-zinc-200/80 text-zinc-500 dark:border-zinc-800"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span>{enabled ? "ON" : "OFF"}</span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>

          {/* Agent Hybrid VPN / Mobile & VPA Auto-Answer Settings */}
          <Card className="overflow-hidden">
            <CardHeader
              title="Agent Hybrid VPN / Mobile Calling & VPA Auto-Answer"
              subtitle="Per-agent WebRTC VPA Auto-Answer and Hybrid Mobile/VPN failover toggles"
              action={<Smartphone className="h-4 w-4 text-indigo-600" />}
            />
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th className="px-4 py-2.5">Agent</th>
                  <th className="px-4 py-2.5">Assigned DID</th>
                  <th className="px-4 py-2.5">VPA Auto-Answer</th>
                  <th className="px-4 py-2.5">Hybrid VPN / Mobile Calling</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {agents.filter((a) => !a.deleted_at).map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-medium">{a.full_name}</td>
                    <td className="px-4 py-3 font-mono text-zinc-500">{a.assigned_did}</td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant={a.vpa_auto_answer ? "primary" : "outline"}
                        onClick={() => {
                          toggleAgentTelephonyFlag(a.id, "vpa_auto_answer");
                          showToast(`VPA Auto-Answer updated for ${a.full_name}`);
                        }}
                      >
                        {a.vpa_auto_answer ? "Enabled" : "Disabled"}
                      </Button>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant={a.hybrid_vpn_mobile ? "primary" : "outline"}
                        onClick={() => {
                          toggleAgentTelephonyFlag(a.id, "hybrid_vpn_mobile");
                          showToast(`Hybrid VPN/Mobile updated for ${a.full_name}`);
                        }}
                      >
                        {a.hybrid_vpn_mobile ? "Hybrid ON" : "WebRTC Only"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === "greetings" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setVgOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Voice Greeting / Prompt
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {voiceGreetings.map((vg) => (
              <Card key={vg.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">{vg.name}</h3>
                    <p className="font-mono text-[11px] text-zinc-400">
                      {vg.category.replace("_", " ")} • {vg.duration_sec}s •{" "}
                      {vg.file_name || "tts_prompt.mp3"} •{" "}
                      {(vg.created_at || "2026-12-06T09:00:00Z").slice(0, 16).replace("T", " ")}
                    </p>
                  </div>
                  <Badge tone="indigo">{vg.category}</Badge>
                </div>
                <p className="rounded-lg bg-zinc-50 p-3 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
                  &ldquo;{vg.script_text}&rdquo;
                </p>
                <div className="flex items-center justify-between pt-1">
                  <Button size="sm" variant="outline" onClick={() => playGreetingBeep(vg.name)}>
                    <Play className="h-3.5 w-3.5" />
                    Play Prompt
                  </Button>
                  <button
                    onClick={() => {
                      deleteVoiceGreeting(vg.id);
                      showToast("Voice greeting deleted");
                    }}
                    className="rounded p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "hours" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-4">
            {(() => {
              const deptCfg =
                departmentHours.find((d) => d.department === activeDept) || departmentHours[0];
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Department Business Hours (Mon–Sun)</h3>
                    <div className="flex gap-1">
                      {(["sales", "support"] as const).map((dept) => (
                        <button
                          key={dept}
                          type="button"
                          onClick={() => setActiveDept(dept)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                            activeDept === dept
                              ? "bg-indigo-600 text-white"
                              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                          }`}
                        >
                          {dept}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-900">
                    <span className="font-medium">Out-of-Hours Action ({activeDept}):</span>
                    <select
                      value={deptCfg?.out_of_hours_action || "voicemail"}
                      onChange={(e) => {
                        updateDepartmentHours(activeDept, {
                          out_of_hours_action: e.target.value as "voicemail" | "ivr" | "sms_auto_reply",
                        });
                        showToast("Updated out-of-hours routing action");
                      }}
                      className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800"
                    >
                      <option value="voicemail">Route to Voicemail</option>
                      <option value="ivr">Play After-Hours IVR</option>
                      <option value="sms_auto_reply">Send SMS Auto-Reply</option>
                    </select>
                  </div>

                  <div className="divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
                    {Object.entries(deptCfg?.days || {}).map(([day, cfg]) => (
                      <div key={day} className="flex items-center justify-between gap-2 py-2">
                        <span className="font-semibold w-12">{day}</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            value={cfg.open}
                            disabled={!cfg.enabled}
                            onChange={(e) =>
                              updateDepartmentHours(activeDept, {
                                days: {
                                  ...deptCfg.days,
                                  [day]: { ...cfg, open: e.target.value },
                                },
                              })
                            }
                            className="rounded border border-zinc-200 px-1.5 py-1 font-mono text-[11px] dark:border-zinc-700 dark:bg-zinc-900"
                          />
                          <span>–</span>
                          <input
                            type="time"
                            value={cfg.close}
                            disabled={!cfg.enabled}
                            onChange={(e) =>
                              updateDepartmentHours(activeDept, {
                                days: {
                                  ...deptCfg.days,
                                  [day]: { ...cfg, close: e.target.value },
                                },
                              })
                            }
                            className="rounded border border-zinc-200 px-1.5 py-1 font-mono text-[11px] dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateDepartmentHours(activeDept, {
                              days: {
                                ...deptCfg.days,
                                [day]: { ...cfg, enabled: !cfg.enabled },
                              },
                            })
                          }
                          className="cursor-pointer"
                        >
                          <Badge tone={cfg.enabled ? "emerald" : "slate"}>
                            {cfg.enabled ? "Open" : "Closed"}
                          </Badge>
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-zinc-100 space-y-2.5 dark:border-zinc-800">
                    <p className="text-xs font-semibold">Office Holidays &amp; Non-Working Days</p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!holName.trim() || !holDate) return;
                        addOrgHoliday({ date: holDate, name: holName.trim() });
                        setHolName("");
                        showToast("Holiday added to routing calendar");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="date"
                        value={holDate}
                        onChange={(e) => setHolDate(e.target.value)}
                        className="rounded-lg border border-zinc-200/80 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                      <input
                        value={holName}
                        onChange={(e) => setHolName(e.target.value)}
                        placeholder="Holiday name (e.g., Christmas)"
                        className="flex-1 rounded-lg border border-zinc-200/80 px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                      <Button size="sm" type="submit">
                        Add
                      </Button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      {orgHolidays.map((h) => (
                        <div
                          key={h.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800"
                        >
                          <span>
                            {h.date}: {h.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              removeOrgHoliday(h.id);
                              showToast("Removed holiday");
                            }}
                            className="hover:text-rose-600 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </Card>

          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldBan className="h-4 w-4 text-rose-600" />
              <h3 className="text-sm font-semibold">Blocked Numbers Manager</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!blockPhone.trim()) return;
                addBlockedNumber(blockPhone.trim(), blockReason.trim() || "Manual block");
                setBlockPhone("");
                setBlockReason("");
                showToast("Number added to blocklist");
              }}
              className="flex gap-2"
            >
              <input
                value={blockPhone}
                onChange={(e) => setBlockPhone(e.target.value)}
                placeholder="+919999900003"
                className="w-40 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
              <input
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Spam / abuse reason"
                className="flex-1 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
              <Button size="sm" type="submit">
                Block
              </Button>
            </form>

            <div className="divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
              {blockedNumbers.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-mono font-semibold">{b.phone_number}</p>
                    <p className="text-[11px] text-zinc-500">{b.reason}</p>
                  </div>
                  <button
                    onClick={() => {
                      removeBlockedNumber(b.id);
                      showToast("Removed from blocklist");
                    }}
                    className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      <Modal open={grpOpen} onClose={() => setGrpOpen(false)} title="Create ACD Queue / User Group">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!grpName.trim()) return;
            addUserGroup({
              name: grpName.trim(),
              extension_number: grpExt,
              routing_strategy: grpStrategy,
              sticky_mode: grpSticky,
              ring_timeout_sec: 25,
              acw_timeout_sec: 30,
              wrap_around_sec: 15,
              max_queue_length: 25,
              queue_number_sound: true,
              call_waiting_sound: true,
              estimated_hold_time_announce: true,
              feedback_ivr_enabled: true,
              member_ids: agents.slice(0, 3).map((a) => a.id),
            });
            setGrpName("");
            setGrpOpen(false);
            showToast("User group queue created");
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1">Queue Name</label>
              <input
                required
                value={grpName}
                onChange={(e) => setGrpName(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Extension</label>
              <input
                value={grpExt}
                onChange={(e) => setGrpExt(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Routing Strategy</label>
              <select
                value={grpStrategy}
                onChange={(e) => setGrpStrategy(e.target.value as RoutingStrategy)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="round_robin">Round Robin</option>
                <option value="parallel">Parallel (Ring All)</option>
                <option value="sequential">Sequential</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sticky Agent Mode</label>
              <select
                value={grpSticky}
                onChange={(e) => setGrpSticky(e.target.value as StickyMode)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="loosely_bind">loosely_bind</option>
                <option value="strictly_bind">strictly_bind</option>
                <option value="fully_bind">fully_bind</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setGrpOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Queue</Button>
          </div>
        </form>
      </Modal>

      <Modal open={vgOpen} onClose={() => setVgOpen(false)} title="Add Voice Greeting / Audio Prompt">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!vgName.trim()) return;
            addVoiceGreeting({
              name: vgName.trim(),
              category: vgCat,
              duration_sec: 15,
              file_name: vgFileName.trim() || "voice_prompt.mp3",
              created_at: new Date().toISOString(),
              script_text: vgScript.trim() || "Thank you for calling CallSync.",
            });
            setVgName("");
            setVgScript("");
            setVgOpen(false);
            showToast("Voice prompt added to library");
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Audio File Upload (.mp3 / .wav)</label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setVgFileName(file.name);
                  if (!vgName) setVgName(file.name.replace(/\.[^.]+$/, ""));
                }
              }}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Prompt Name</label>
            <input
              required
              value={vgName}
              onChange={(e) => setVgName(e.target.value)}
              placeholder="e.g., Festive Holiday Greeting"
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              value={vgCat}
              onChange={(e) => setVgCat(e.target.value as VoiceGreetingItem["category"])}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="welcome">Welcome Greeting</option>
              <option value="hold_music">Hold Music</option>
              <option value="queue_prompt">Queue Position Prompt</option>
              <option value="feedback_ivr">Post-Call Feedback IVR</option>
              <option value="voicemail">Voicemail</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">TTS / Audio Script</label>
            <textarea
              rows={3}
              value={vgScript}
              onChange={(e) => setVgScript(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setVgOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Prompt</Button>
          </div>
        </form>
      </Modal>

      {/* Add DID Modal */}
      <Modal open={didOpen} onClose={() => setDidOpen(false)} title="Add / Assign DID Number">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!didPhone.trim()) return;
            addDid({
              country_code: didCountry,
              phone_number: didPhone.trim(),
              route_type: didRouteType,
              route_target_id: didTargetId || activeIvr?.id || null,
              assigned_at: new Date().toISOString(),
            });
            setDidOpen(false);
            showToast("DID number configured");
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Country Code</label>
              <input
                value={didCountry}
                onChange={(e) => setDidCountry(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div className="col-span-2">
              <label className="block font-medium mb-1">DID Phone Number</label>
              <input
                required
                value={didPhone}
                onChange={(e) => setDidPhone(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Route Type</label>
              <select
                value={didRouteType}
                onChange={(e) => setDidRouteType(e.target.value as DidRouteType)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="ivr">IVR Flow</option>
                <option value="user_group">User Group / ACD</option>
                <option value="ai_bot">Gemini AI Voice Bot</option>
                <option value="voicemail">Voicemail</option>
                <option value="missed_call">Missed Call</option>
                <option value="webhook">Webhook</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Target Destination</label>
              <select
                value={didTargetId}
                onChange={(e) => setDidTargetId(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="">Auto Select Default</option>
                {ivrFlows.map((f) => (
                  <option key={f.id} value={f.id}>
                    IVR: {f.name}
                  </option>
                ))}
                {userGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Queue: {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDidOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Assign DID</Button>
          </div>
        </form>
      </Modal>

      {/* New IVR Flow Modal */}
      <Modal open={newIvrOpen} onClose={() => setNewIvrOpen(false)} title="Create IVR Flow">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newIvrName.trim()) return;
            const created = addIvrFlow({
              name: newIvrName.trim(),
              description: newIvrDesc.trim() || "Custom multi-level IVR routing flow",
            });
            setSelectedIvrId(created.id);
            setNodes((created.nodes_json as unknown as Node[]) || []);
            setEdges((created.edges_json as unknown as Edge[]) || []);
            setNewIvrName("");
            setNewIvrDesc("");
            setNewIvrOpen(false);
            showToast(`Created IVR Flow: ${created.name}`);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-medium mb-1">IVR Name</label>
            <input
              required
              value={newIvrName}
              onChange={(e) => setNewIvrName(e.target.value)}
              placeholder="e.g., Support Ringing IVR"
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Description</label>
            <textarea
              rows={2}
              value={newIvrDesc}
              onChange={(e) => setNewIvrDesc(e.target.value)}
              placeholder="Describe menu prompts and fallback rules"
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setNewIvrOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Flow</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
