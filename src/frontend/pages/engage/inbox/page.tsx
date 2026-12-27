"use client";

import React, { useMemo, useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  Phone,
  Search,
  Send,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";

export default function UnifiedInboxPage() {
  const {
    contacts,
    messages,
    leads,
    leadStages,
    agents,
    currentAgentId,
    templates,
    sendMessage,
    assignChatAgent,
    convertChatToLead,
    openCustomer360,
    startSoftphoneCall,
    showToast,
  } = useRevOSStore();

  const [search, setSearch] = useState("");
  const [threadFilter, setThreadFilter] = useState<"all" | "assigned" | "unread">("all");
  const [selectedContactId, setSelectedContactId] = useState(contacts[0]?.id || "");
  const [draft, setDraft] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);

  const conversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts
      .map((c) => {
        const thread = messages.filter((m) => m.contact_id === c.id);
        const last = thread[thread.length - 1];
        return { contact: c, thread, last };
      })
      .filter((item) => q || item.thread.length > 0 || item.contact.id === selectedContactId)
      .filter((item) => {
        if (threadFilter === "assigned") {
          return item.last?.assigned_agent_id === currentAgentId;
        }
        if (threadFilter === "unread") {
          return item.last?.direction === "inbound";
        }
        return true;
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.contact.full_name.toLowerCase().includes(q) ||
          item.contact.phone.toLowerCase().includes(q) ||
          (item.contact.company || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const at = a.last ? new Date(a.last.created_at).getTime() : 0;
        const bt = b.last ? new Date(b.last.created_at).getTime() : 0;
        return bt - at;
      });
  }, [contacts, messages, search, threadFilter, currentAgentId, selectedContactId]);

  const activeContact = contacts.find((c) => c.id === selectedContactId) || contacts[0];
  const activeThread = useMemo(
    () => messages.filter((m) => m.contact_id === activeContact?.id),
    [messages, activeContact]
  );
  const existingLead = leads.find((l) => l.contact_id === activeContact?.id);
  const leadStage = leadStages.find((s) => s.id === existingLead?.stage_id);
  const assignedAgentId = activeThread[activeThread.length - 1]?.assigned_agent_id || agents[0]?.id;

  const waTemplates = templates.filter((t) => t.channel === "whatsapp");

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContact || !draft.trim()) return;
    sendMessage({
      contactId: activeContact.id,
      channel: "whatsapp",
      content: draft.trim(),
      mediaUrl: mediaUrl.trim() || undefined,
    });
    setDraft("");
    setMediaUrl("");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            WhatsApp &amp; Omnichannel Team Inbox
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Search contacts, reply on WhatsApp, and convert conversations into leads.
          </p>
        </div>
        <Badge tone="emerald">Meta WhatsApp Cloud API • Realtime</Badge>
      </div>

      <Card className="grid h-[640px] grid-cols-1 overflow-hidden md:grid-cols-12">
        {/* Pane 1: Conversation List + Filters */}
        <div className="flex flex-col border-r border-zinc-200/80 md:col-span-3 bg-zinc-50/50 dark:border-zinc-800 dark:bg-zinc-900/40">
          <div className="p-3 border-b border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#111215] space-y-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search threads..."
                className="w-full rounded-lg border border-zinc-200/80 bg-zinc-50 pl-8 pr-3 py-1.5 text-xs focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div className="grid grid-cols-3 gap-1 text-[11px] font-medium">
              {(["all", "assigned", "unread"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setThreadFilter(f)}
                  className={`rounded-md py-1 capitalize cursor-pointer ${
                    threadFilter === f
                      ? "bg-indigo-600 text-white"
                      : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
            {conversations.map(({ contact, last }) => {
              const selected = contact.id === activeContact?.id;
              return (
                <button
                  key={contact.id}
                  onClick={() => setSelectedContactId(contact.id)}
                  className={`w-full p-3.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-indigo-50/80 border-l-2 border-indigo-600 dark:bg-indigo-950/40"
                      : "hover:bg-white dark:hover:bg-zinc-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {contact.full_name}
                    </p>
                    <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                      {last ? formatRelativeTime(last.created_at) : ""}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                    {last?.content || "Start conversation..."}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pane 2: Live Chat Thread */}
        {activeContact && (
          <div className="flex flex-col md:col-span-6 bg-white dark:bg-[#111215]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {activeContact.full_name}
                </p>
                <p className="font-mono text-[11px] text-zinc-500">{activeContact.phone}</p>
              </div>
              <select
                aria-label="Assign agent"
                value={assignedAgentId}
                onChange={(e) => {
                  assignChatAgent(activeContact.id, e.target.value);
                  showToast("Conversation assigned");
                }}
                className="h-8 rounded-lg border border-zinc-200/80 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    Agent: {a.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAFA] dark:bg-[#0B0C0E]">
              {activeThread.map((msg) => {
                const isOut = msg.direction === "outbound";
                return (
                  <div key={msg.id} className={`flex ${isOut ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs shadow-2xs ${
                        isOut
                          ? "bg-indigo-600 text-white rounded-br-xs"
                          : "bg-white border border-zinc-200/80 text-zinc-800 rounded-bl-xs dark:bg-[#111215] dark:border-zinc-800 dark:text-zinc-100"
                      }`}
                    >
                      <p className="leading-relaxed">{msg.content}</p>
                      {msg.media_url && (
                        <p className="mt-1 text-[10px] underline opacity-85">
                          Attachment: {msg.media_url}
                        </p>
                      )}
                      <div
                        className={`mt-1 flex items-center justify-end gap-1 font-mono text-[10px] ${
                          isOut ? "text-indigo-100" : "text-zinc-400"
                        }`}
                      >
                        <span>{formatRelativeTime(msg.created_at)}</span>
                        {isOut && <span className="capitalize" role="status">{msg.status}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {showTemplates && (
              <div className="border-t border-zinc-200/80 bg-indigo-50/60 p-3 space-y-1.5 dark:border-zinc-800 dark:bg-indigo-950/30">
                <p className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Approved Meta WhatsApp Templates
                </p>
                <div className="flex flex-wrap gap-2">
                  {waTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => {
                        setDraft(
                          tpl.body
                            .replace("{{1}}", activeContact.full_name.split(" ")[0])
                            .replace("{{2}}", "Tomorrow 4:00 PM")
                            .replace("{{3}}", "https://meet.google.com/bx-demo-01")
                        );
                        setShowTemplates(false);
                      }}
                      className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-zinc-700 hover:bg-indigo-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="border-t border-zinc-200/80 p-3 space-y-2 bg-white dark:border-zinc-800 dark:bg-[#111215]"
            >
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowTemplates(!showTemplates)}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Templates
                </Button>
                <div className="relative flex-1">
                  <ImageIcon className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
                  <input
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="Optional image URL..."
                    className="w-full rounded-lg border border-zinc-200/80 pl-8 pr-3 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Reply to ${activeContact.full_name}...`}
                  className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-2 text-xs focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button type="submit">
                  <Send className="h-3.5 w-3.5" />
                  Send
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Pane 3: Contact & Lead Quick Card */}
        {activeContact && (
          <div className="hidden md:flex flex-col border-l border-zinc-200/80 md:col-span-3 p-4 space-y-4 bg-zinc-50/40 dark:border-zinc-800 dark:bg-zinc-900/30">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                <User className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {activeContact.full_name}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  {activeContact.company || "Independent"}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-[#111215]">
              <div className="flex justify-between">
                <span className="text-zinc-500">Phone</span>
                <span className="font-mono">{activeContact.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Pipeline</span>
                <Badge tone={existingLead ? "indigo" : "slate"}>
                  {leadStage?.name || "Not a Lead"}
                </Badge>
              </div>
              {existingLead && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Deal Value</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatCurrency(existingLead.deal_value)}
                  </span>
                </div>
              )}
            </div>

            <Button
              size="sm"
              className="w-full"
              variant={existingLead ? "outline" : "primary"}
              onClick={() => {
                convertChatToLead(activeContact.id);
                showToast(
                  existingLead
                    ? "Contact is already in Pipeline"
                    : "Converted WhatsApp chat to Pipeline Lead!"
                );
              }}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {existingLead ? "In Pipeline" : "Convert Chat to Lead"}
            </Button>

            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() =>
                startSoftphoneCall(activeContact.phone, activeContact.id, activeContact.full_name)
              }
            >
              <Phone className="h-3.5 w-3.5" />
              Call Contact
            </Button>

            <Button
              size="sm"
              variant="ghost"
              className="w-full"
              onClick={() => openCustomer360(activeContact.id)}
            >
              Open Customer 360° Drawer
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
