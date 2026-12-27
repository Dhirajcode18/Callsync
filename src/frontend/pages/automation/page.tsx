"use client";

import React, { useMemo, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Play, Plus, Power, Workflow } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader, Modal } from "@/components/ui/primitives";
import type { WorkflowModule } from "@/types/revos";

export default function WorkflowAutomationPage() {
  const { workflows, addWorkflow, toggleWorkflowActive, executeWorkflowRule, showToast } =
    useRevOSStore();

  const [selectedId, setSelectedId] = useState(workflows[0]?.id || "");
  const [open, setOpen] = useState(false);

  const [name, setName] = useState("");
  const [wfModule, setWfModule] = useState<WorkflowModule>("lead");
  const [triggerEvent, setTriggerEvent] = useState("lead_created");
  const [condField, setCondField] = useState("source");
  const [condVal, setCondVal] = useState("shopify");
  const [actionType, setActionType] = useState("send_whatsapp");

  const selectedWorkflow = workflows.find((w) => w.id === selectedId) || workflows[0];

  const { nodes, edges } = useMemo(() => {
    if (!selectedWorkflow) return { nodes: [] as Node[], edges: [] as Edge[] };
    if (selectedWorkflow.flow_canvas_json?.nodes?.length) {
      return {
        nodes: selectedWorkflow.flow_canvas_json.nodes as unknown as Node[],
        edges: (selectedWorkflow.flow_canvas_json.edges || []) as unknown as Edge[],
      };
    }
    const generatedNodes: Node[] = [
      { id: "t", position: { x: 200, y: 30 }, data: { label: `Trigger: ${selectedWorkflow.trigger_event}` } },
      {
        id: "c",
        position: { x: 200, y: 130 },
        data: {
          label: `If ${selectedWorkflow.conditions_json[0]?.field || "any"} == ${selectedWorkflow.conditions_json[0]?.value || "*"}`,
        },
      },
      ...selectedWorkflow.actions_json.map((a, idx) => ({
        id: `a-${idx}`,
        position: { x: 80 + idx * 240, y: 240 },
        data: { label: `Action: ${a.type}` },
      })),
    ];
    const generatedEdges: Edge[] = [
      { id: "e-tc", source: "t", target: "c", animated: true },
      ...selectedWorkflow.actions_json.map((_, idx) => ({
        id: `e-ca-${idx}`,
        source: "c",
        target: `a-${idx}`,
        animated: true,
      })),
    ];
    return { nodes: generatedNodes, edges: generatedEdges };
  }, [selectedWorkflow]);

  const handleTestRun = async (id: string) => {
    const rule = workflows.find((w) => w.id === id);
    if (!rule) return;
    await fetch("/api/workflows/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId: rule.id, triggerEvent: rule.trigger_event, rule }),
    }).catch(() => {});
    executeWorkflowRule(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            No-Code Workflow Automation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Visual rule engine triggered by Call, Lead, and Chat events with automated actions.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          New Workflow Rule
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Rule List */}
        <div className="xl:col-span-5 space-y-3">
          {workflows.map((wf) => (
            <Card
              key={wf.id}
              className={`p-4 cursor-pointer transition-colors ${
                wf.id === selectedWorkflow?.id ? "border-indigo-500 ring-1 ring-indigo-500/20" : ""
              }`}
            >
              <div onClick={() => setSelectedId(wf.id)} className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Workflow className="h-4 w-4 text-indigo-600 shrink-0" />
                    <h3 className="text-sm font-semibold text-slate-900">{wf.name}</h3>
                  </div>
                  <Badge tone={wf.is_active ? "emerald" : "slate"}>
                    {wf.is_active ? "Active" : "Paused"}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">{wf.description}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <Badge tone="indigo">Module: {wf.module}</Badge>
                  <Badge tone="sky">Event: {wf.trigger_event}</Badge>
                  <span className="text-slate-400 ml-auto">{wf.runs_count || 0} runs</span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    toggleWorkflowActive(wf.id);
                    showToast(wf.is_active ? "Workflow paused" : "Workflow activated");
                  }}
                >
                  <Power className="h-3 w-3" />
                  {wf.is_active ? "Pause" : "Activate"}
                </Button>
                <Button size="sm" onClick={() => handleTestRun(wf.id)}>
                  <Play className="h-3 w-3" />
                  Test Run
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {/* React Flow Canvas */}
        <Card className="xl:col-span-7 overflow-hidden">
          <CardHeader
            title={selectedWorkflow?.name || "Workflow Visual Canvas"}
            subtitle="Interactive React Flow automation graph"
          />
          <div className="h-[460px] w-full bg-slate-50">
            <ReactFlow nodes={nodes} edges={edges} fitView>
              <Controls />
              <Background gap={16} size={1} />
            </ReactFlow>
          </div>
        </Card>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create No-Code Workflow Rule">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addWorkflow({
              name: name.trim(),
              description: `When ${triggerEvent} (${condField} = ${condVal}), run ${actionType}`,
              module: wfModule,
              trigger_event: triggerEvent,
              conditions_json: [{ field: condField, op: "equals", value: condVal }],
              actions_json: [{ type: actionType, config: { auto: "true" } }],
              is_active: true,
            });
            setName("");
            setOpen(false);
            showToast("Workflow rule created");
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Rule Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Shopify Order -> WhatsApp Confirmation"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Module</label>
              <select
                value={wfModule}
                onChange={(e) => setWfModule(e.target.value as WorkflowModule)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="call">Call</option>
                <option value="lead">Lead</option>
                <option value="chat">Chat</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Trigger Event</label>
              <select
                value={triggerEvent}
                onChange={(e) => setTriggerEvent(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="call_ended">call_ended</option>
                <option value="lead_created">lead_created</option>
                <option value="lead_stage_changed">lead_stage_changed</option>
                <option value="chat_received">chat_received</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Condition Field</label>
              <input
                value={condField}
                onChange={(e) => setCondField(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Equals Value</label>
              <input
                value={condVal}
                onChange={(e) => setCondVal(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Action</label>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="send_whatsapp">Send WhatsApp Template</option>
              <option value="send_email">Send Email</option>
              <option value="create_task">Create Follow-up Task</option>
              <option value="create_ticket">Create Support Ticket</option>
              <option value="assign_user">Round-Robin Assign User</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Workflow</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
