"use client";

import React, { useState } from "react";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader } from "@/components/ui/primitives";
import type { MasterListType } from "@/types/revos";

const MASTER_CATEGORIES: Array<{ id: MasterListType; label: string; desc: string }> = [
  { id: "tags", label: "1. Custom Tags", desc: "Contact & lead segmentation tags" },
  { id: "call_dispositions", label: "2. Call Dispositions", desc: "Post-call outcomes in Softphone Dock" },
  { id: "break_hold_reasons", label: "3. Break / Hold Reasons", desc: "Agent adherence break & hold statuses" },
  { id: "issue_types", label: "4. Ticket Issue Types", desc: "Categories on Support Tickets" },
  { id: "customer_statuses", label: "5. Customer Status", desc: "Lifecycle status labels for accounts" },
  { id: "task_types", label: "6. Task Types", desc: "Activity & follow-up task classifications" },
  { id: "quotation_statuses", label: "7. Quotation Status", desc: "Proposal & quote approval stages" },
];

export default function MasterListsSettingsPage() {
  const { masterLists, addMasterListItem, deleteMasterListItem, showToast } = useRevOSStore();
  const [activeType, setActiveType] = useState<MasterListType>("tags");
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState("#4F46E5");

  const items = masterLists.filter((m) => m.list_type === activeType);
  const meta = MASTER_CATEGORIES.find((c) => c.id === activeType)!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Other Settings — 7 Master Dropdown Lists
        </h1>
        <p className="text-xs text-zinc-500 mt-0.5">
          Customize Tags, Call Dispositions, Break/Hold Reasons, Issue Types, Customer Statuses, Task Types, and Quotation Statuses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-1.5">
          {MASTER_CATEGORIES.map((cat) => {
            const count = masterLists.filter((m) => m.list_type === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveType(cat.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs transition-colors cursor-pointer ${
                  activeType === cat.id
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                    : "border-zinc-200/80 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-[#111215] dark:text-zinc-300"
                }`}
              >
                <div>
                  <p className="font-semibold">{cat.label}</p>
                  <p className="text-[11px] opacity-75">{cat.desc}</p>
                </div>
                <Badge tone="slate">{count}</Badge>
              </button>
            );
          })}
        </div>

        <Card className="lg:col-span-8 p-5 space-y-4">
          <CardHeader
            title={meta.label}
            subtitle={meta.desc}
            action={<ListChecks className="h-4 w-4 text-indigo-600" />}
            className="px-0 pt-0"
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newLabel.trim()) return;
              addMasterListItem(activeType, newLabel.trim(), newColor);
              setNewLabel("");
              showToast(`Added "${newLabel.trim()}" to ${meta.label}`);
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={`Add new value to ${meta.label}...`}
              className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              className="h-9 w-12 rounded-lg border border-zinc-200/80 p-1 cursor-pointer"
            />
            <Button type="submit">
              <Plus className="h-3.5 w-3.5" />
              Add Value
            </Button>
          </form>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full" style={{ background: item.color }} />
                  <span className="font-medium">{item.label}</span>
                </div>
                <button
                  onClick={() => {
                    deleteMasterListItem(item.id);
                    showToast("Item removed");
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
    </div>
  );
}
