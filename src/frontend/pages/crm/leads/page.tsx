"use client";

import React, { useMemo, useState } from "react";
import {
  Kanban,
  Megaphone,
  Phone,
  Plus,
  Table2,
  UserCheck,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, Modal } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

export default function LeadsPipelinePage() {
  const {
    leads,
    leadStages,
    contacts,
    agents,
    moveLeadStage,
    bulkAssignLeads,
    addLead,
    openCustomer360,
    startSoftphoneCall,
    showToast,
  } = useRevOSStore();

  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAgentId, setBulkAgentId] = useState(agents[0]?.id || "");
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);

  const [newModal, setNewModal] = useState(false);
  const [newContactId, setNewContactId] = useState(contacts[0]?.id || "");
  const [newStageId, setNewStageId] = useState(leadStages[0]?.id || "");
  const [newSource, setNewSource] = useState("website");
  const [newValue, setNewValue] = useState("65000");

  const sortedStages = useMemo(
    () => leadStages.slice().sort((a, b) => a.sort_order - b.sort_order),
    [leadStages]
  );

  const filteredLeads = useMemo(() => {
    if (stageFilter === "all") return leads;
    return leads.filter((l) => l.stage_id === stageFilter);
  }, [leads, stageFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Leads Pipeline</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Drag-and-drop Kanban board, bulk-action Data Table, and 3-Column Customer 360° Workspace.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              onClick={() => setViewMode("kanban")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === "table"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Data Table
            </button>
          </div>
          <Button onClick={() => setNewModal(true)}>
            <Plus className="h-4 w-4" />
            New Lead
          </Button>
        </div>
      </div>

      {/* Stage Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setStageFilter("all")}
          className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
            stageFilter === "all"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          All Stages ({leads.length})
        </button>
        {sortedStages.map((st) => {
          const count = leads.filter((l) => l.stage_id === st.id).length;
          return (
            <button
              key={st.id}
              onClick={() => setStageFilter(st.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                stageFilter === st.id
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: st.color }} />
              {st.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
          <span className="font-semibold text-indigo-900">
            {selectedIds.length} lead(s) selected
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkAgentId}
              onChange={(e) => setBulkAgentId(e.target.value)}
              className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.full_name}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              onClick={() => {
                bulkAssignLeads(selectedIds, bulkAgentId);
                showToast(`Assigned ${selectedIds.length} leads`);
                setSelectedIds([]);
              }}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Bulk Assign
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                showToast(`Added ${selectedIds.length} leads to outbound campaign queue`);
                setSelectedIds([]);
              }}
            >
              <Megaphone className="h-3.5 w-3.5" />
              Enroll in Campaign
            </Button>
          </div>
        </div>
      )}

      {viewMode === "kanban" ? (
        /* Drag-and-Drop Kanban Board */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {sortedStages
            .filter((st) => stageFilter === "all" || stageFilter === st.id)
            .map((stage) => {
              const colLeads = filteredLeads.filter((l) => l.stage_id === stage.id);
              const colValue = colLeads.reduce((s, l) => s + l.deal_value, 0);
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedLeadId) {
                      moveLeadStage(draggedLeadId, stage.id);
                      showToast(`Moved deal to ${stage.name}`);
                      setDraggedLeadId(null);
                    }
                  }}
                  className="w-72 shrink-0 rounded-xl border border-slate-200 bg-slate-100/70 p-3 space-y-3"
                >
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: stage.color }} />
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                        {stage.name}
                      </h3>
                      <Badge tone="slate">{colLeads.length}</Badge>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {formatCurrency(colValue)}
                    </span>
                  </div>

                  <div className="space-y-2.5 min-h-[160px]">
                    {colLeads.map((lead) => {
                      const contact = contacts.find((c) => c.id === lead.contact_id);
                      const owner = agents.find((a) => a.id === lead.assigned_to);
                      return (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={() => setDraggedLeadId(lead.id)}
                          onClick={() => contact && openCustomer360(contact.id)}
                          className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs hover:border-indigo-300 cursor-pointer space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-slate-900">
                                {contact?.full_name || "Unknown"}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {contact?.company || "Independent"}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-indigo-700">
                              {formatCurrency(lead.deal_value)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                            <span className="capitalize rounded bg-slate-100 px-1.5 py-0.5">
                              {lead.source.replace("_", " ")}
                            </span>
                            <span>{owner?.full_name.split(" ")[0] || "Unassigned"}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        /* Bulk Action Data Table */
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.length > 0 && selectedIds.length === filteredLeads.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filteredLeads.map((l) => l.id) : [])
                      }
                    />
                  </th>
                  <th className="px-4 py-2.5">Lead / Contact</th>
                  <th className="px-4 py-2.5">Stage</th>
                  <th className="px-4 py-2.5">Source</th>
                  <th className="px-4 py-2.5">Deal Value</th>
                  <th className="px-4 py-2.5">Owner</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.map((lead) => {
                  const contact = contacts.find((c) => c.id === lead.contact_id);
                  const owner = agents.find((a) => a.id === lead.assigned_to);
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => contact && openCustomer360(contact.id)}
                          className="font-semibold text-indigo-600 hover:underline cursor-pointer"
                        >
                          {contact?.full_name}
                        </button>
                        <p className="text-[11px] text-slate-400">
                          {contact?.company} • {contact?.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={lead.stage_id}
                          onChange={(e) => {
                            moveLeadStage(lead.id, e.target.value);
                            showToast("Stage updated");
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                        >
                          {sortedStages.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-600">
                        {lead.source.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(lead.deal_value)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{owner?.full_name || "Unassigned"}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {contact && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                startSoftphoneCall(contact.phone, contact.id, contact.full_name)
                              }
                            >
                              <Phone className="h-3 w-3" />
                              Call
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => contact && openCustomer360(contact.id)}
                          >
                            360°
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={newModal} onClose={() => setNewModal(false)} title="Create Pipeline Lead">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addLead({
              contact_id: newContactId,
              stage_id: newStageId,
              assigned_to: agents[0]?.id || null,
              source: newSource,
              deal_value: Number(newValue) || 0,
              status: "open",
            });
            setNewModal(false);
            showToast("Lead created in pipeline");
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact</label>
            <select
              value={newContactId}
              onChange={(e) => setNewContactId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.company})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stage</label>
              <select
                value={newStageId}
                onChange={(e) => setNewStageId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {sortedStages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deal Value (INR)</label>
              <input
                type="number"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Lead Source</label>
            <select
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="website">Website</option>
              <option value="meta_ads">Meta Ads</option>
              <option value="indiamart">IndiaMART</option>
              <option value="justdial">Justdial</option>
              <option value="shopify">Shopify</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setNewModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Lead</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
