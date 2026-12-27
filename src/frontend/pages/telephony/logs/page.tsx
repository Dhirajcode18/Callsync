"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  FileAudio,
  Pause,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Play,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { formatDuration, formatRelativeTime } from "@/lib/utils";
import type { CallLog } from "@/types/revos";

export default function CallLogsPage() {
  const { calls, contacts, agents, openCustomer360 } = useRevOSStore();
  const [search, setSearch] = useState("");
  const [directionFilter, setDirectionFilter] = useState("all");
  const [sentimentFilter, setSentimentFilter] = useState("all");
  const [selectedCall, setSelectedCall] = useState<CallLog | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filteredCalls = useMemo(() => {
    const q = search.trim().toLowerCase();
    return calls.filter((c) => {
      if (directionFilter !== "all" && c.direction !== directionFilter) return false;
      if (sentimentFilter !== "all" && c.sentiment !== sentimentFilter) return false;
      if (!q) return true;
      const contact = contacts.find((ct) => ct.id === c.contact_id);
      return (
        c.to_number.toLowerCase().includes(q) ||
        c.from_number.toLowerCase().includes(q) ||
        (contact?.full_name || "").toLowerCase().includes(q) ||
        (c.disposition || "").toLowerCase().includes(q)
      );
    });
  }, [calls, contacts, search, directionFilter, sentimentFilter]);

  const togglePlayRecording = (callId: string) => {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (playingId === callId) {
      setPlayingId(null);
      return;
    }
    setPlayingId(callId);
    try {
      const ctx = new window.AudioContext();
      audioCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(523.25, ctx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      stopTimerRef.current = setTimeout(() => {
        osc.stop();
        ctx.close().catch(() => {});
        setPlayingId(null);
      }, 2200);
    } catch {
      stopTimerRef.current = setTimeout(() => setPlayingId(null), 2200);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Call Logs & AI Call Intelligence
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Filterable call recordings, Deepgram transcripts, Gemini AI summaries, and sentiment scoring.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by phone number, contact, or disposition..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">All Directions</option>
          <option value="inbound">Inbound</option>
          <option value="outbound">Outbound</option>
          <option value="predictive">Predictive</option>
          <option value="progressive">Progressive</option>
          <option value="obd">OBD</option>
        </select>
        <select
          value={sentimentFilter}
          onChange={(e) => setSentimentFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">All Sentiments</option>
          <option value="positive">Positive</option>
          <option value="neutral">Neutral</option>
          <option value="negative">Negative</option>
        </select>
      </Card>

      {/* Call Logs Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Contact & Numbers</th>
                <th className="px-4 py-2.5">Direction</th>
                <th className="px-4 py-2.5">Agent</th>
                <th className="px-4 py-2.5">Duration</th>
                <th className="px-4 py-2.5">Recording</th>
                <th className="px-4 py-2.5">AI Sentiment</th>
                <th className="px-4 py-2.5">Disposition</th>
                <th className="px-4 py-2.5 text-right">Transcript</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCalls.map((call) => {
                const contact = contacts.find((c) => c.id === call.contact_id);
                const agent = agents.find((a) => a.id === call.agent_id);
                const isPlaying = playingId === call.id;
                return (
                  <tr key={call.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      {contact ? (
                        <button
                          onClick={() => openCustomer360(contact.id)}
                          className="font-semibold text-indigo-600 hover:underline cursor-pointer"
                        >
                          {contact.full_name}
                        </button>
                      ) : (
                        <span className="font-medium text-slate-800">{call.to_number}</span>
                      )}
                      <p className="text-[11px] font-mono text-slate-400">
                        {call.from_number} → {call.to_number}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 capitalize font-medium text-slate-700">
                        {call.status === "missed" ? (
                          <PhoneMissed className="h-3.5 w-3.5 text-rose-500" />
                        ) : call.direction === "inbound" ? (
                          <PhoneIncoming className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <PhoneOutgoing className="h-3.5 w-3.5 text-indigo-600" />
                        )}
                        {call.direction}
                      </span>
                      <p className="text-[10px] text-slate-400">{formatRelativeTime(call.created_at)}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{agent?.full_name || "IVR / Bot"}</td>
                    <td className="px-4 py-3 font-mono">{formatDuration(call.duration_sec)}</td>
                    <td className="px-4 py-3">
                      {call.duration_sec > 0 ? (
                        <button
                          onClick={() => togglePlayRecording(call.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            isPlaying
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                          {isPlaying ? "Playing..." : "Play Audio"}
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {call.sentiment ? (
                        <Badge
                          tone={
                            call.sentiment === "positive"
                              ? "emerald"
                              : call.sentiment === "negative"
                                ? "rose"
                                : "amber"
                          }
                        >
                          {call.sentiment}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{call.disposition || call.status}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelectedCall(call)}>
                        <Sparkles className="h-3 w-3 text-indigo-600" />
                        AI Summary
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* AI Transcript Slide-over Drawer */}
      {selectedCall && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <FileAudio className="h-4 w-4 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    AI Call Transcript & Summary
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    SID: {selectedCall.provider_call_sid}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCall(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Gemini AI Summary
                  </span>
                  {selectedCall.sentiment && (
                    <Badge
                      tone={
                        selectedCall.sentiment === "positive"
                          ? "emerald"
                          : selectedCall.sentiment === "negative"
                            ? "rose"
                            : "amber"
                      }
                    >
                      {selectedCall.sentiment}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {selectedCall.ai_summary || "No AI summary generated for this call."}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Deepgram Speech-to-Text Transcript
                </h4>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                  {selectedCall.transcript || "No speech transcript recorded (missed/unanswered call)."}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                <h4 className="font-semibold text-slate-800">Disposition & Agent Notes</h4>
                <p>
                  <span className="text-slate-500">Disposition:</span>{" "}
                  <strong>{selectedCall.disposition || "None"}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Notes:</span> {selectedCall.notes || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
