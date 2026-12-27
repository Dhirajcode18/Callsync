"use client";

import React, { useState } from "react";
import { Layers, Plus, Trash2, Users } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, Modal } from "@/components/ui/primitives";
import { formatRelativeTime } from "@/lib/utils";

export default function SegmentsPage() {
  const { segments, contacts, addSegment, deleteSegment, showToast } = useRevOSStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [ruleField, setRuleField] = useState("source");
  const [ruleValue, setRuleValue] = useState("meta_ads");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSegment({
      name: name.trim(),
      description: description.trim() || "Custom audience segment",
      filter_rules: { [ruleField]: ruleValue },
    });
    setName("");
    setDescription("");
    setModalOpen(false);
    showToast("Segment created");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Audience Segments</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Group contacts with dynamic filter rules for targeted dialer, WhatsApp, and ad campaigns.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          New Segment
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {segments.map((seg) => {
          const count = contacts.filter((c) => c.segment_id === seg.id).length;
          return (
            <Card key={seg.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                      <Layers className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{seg.name}</h3>
                      <p className="text-[11px] text-slate-400">
                        Created {formatRelativeTime(seg.created_at)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      deleteSegment(seg.id);
                      showToast("Segment deleted");
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete segment"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-3 text-xs text-slate-600">{seg.description}</p>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-50 p-2.5 font-mono text-[11px] text-slate-700">
                  {JSON.stringify(seg.filter_rules, null, 2)}
                </pre>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <Badge tone="indigo">
                  <Users className="h-3 w-3" />
                  {count} Contacts
                </Badge>
                <span className="text-[11px] font-medium text-emerald-600">Sync Ready</span>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Audience Segment">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Segment Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., High-Intent Demo Signups"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Leads requesting enterprise pricing in last 7 days"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Filter Rule Field</label>
              <select
                value={ruleField}
                onChange={(e) => setRuleField(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="source">Lead Source</option>
                <option value="city">City</option>
                <option value="is_customer">Is Customer</option>
                <option value="deal_value_gte">Min Deal Value</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Match Value</label>
              <input
                value={ruleValue}
                onChange={(e) => setRuleValue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Segment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
