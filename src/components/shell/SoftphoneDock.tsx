"use client";

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightLeft,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  Delete,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  Play,
  Settings,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { cn, formatDuration, formatRelativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

const DIAL_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

export function SoftphoneDock() {
  const {
    softphone,
    agents,
    userGroups,
    calls,
    contacts,
    masterLists,
    toggleSoftphoneOpen,
    setDialNumber,
    startSoftphoneCall,
    endSoftphoneCall,
    toggleMute,
    toggleHold,
    transferCall,
    saveCallDisposition,
    dismissDisposition,
    submitInCallSurvey,
  } = useRevOSStore();

  const [activeTab, setActiveTab] = useState<"dialpad" | "active" | "survey" | "recent">("dialpad");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showTransfer, setShowTransfer] = useState(false);
  const [surveyInterest, setSurveyInterest] = useState("Enterprise (25+ seats)");
  const [disposition, setDisposition] = useState("Interested - Demo Scheduled");
  const [notes, setNotes] = useState("");
  const [followUpTitle, setFollowUpTitle] = useState("");
  const [followUpAt, setFollowUpAt] = useState("2026-12-07T11:00");

  // In-Call Web Form / Survey state
  const [wfName, setWfName] = useState("");
  const [wfPhone, setWfPhone] = useState("");
  const [wfCompany, setWfCompany] = useState("");
  const [wfNotes, setWfNotes] = useState("");

  const customDispositions = masterLists.filter((m) => m.list_type === "call_dispositions");

  useEffect(() => {
    if (softphone.callState !== "connected" || !softphone.startedAtMs) {
      return;
    }
    const timer = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - softphone.startedAtMs!) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [softphone.callState, softphone.startedAtMs]);

  const displayElapsedSec =
    softphone.callState === "connected" && softphone.startedAtMs ? elapsedSec : 0;

  if (softphone.isMinimized) {
    return (
      <div className="no-print fixed bottom-4 right-4 z-40">
        <button
          onClick={() => toggleSoftphoneOpen(true)}
          className={cn(
            "flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-xs font-semibold shadow-lg transition-all cursor-pointer",
            softphone.callState === "connected"
              ? "border-emerald-500 bg-emerald-600 text-white animate-pulse"
              : "border-zinc-200/80 bg-[#0B0C0E] text-white hover:bg-zinc-800 dark:border-zinc-700"
          )}
        >
          <PhoneCall className="h-4 w-4" />
          <span className="tabular-nums">
            {softphone.callState === "connected"
              ? `Live: ${softphone.activeContactName} (${formatDuration(displayElapsedSec)})`
              : "CallSync Softphone"}
          </span>
          <ChevronUp className="h-3.5 w-3.5 opacity-80" />
        </button>
      </div>
    );
  }

  const effectiveTab =
    softphone.callState === "connected" || softphone.showDispositionModal
      ? "active"
      : activeTab;

  return (
    <div className="no-print fixed bottom-4 right-4 z-40 w-[348px] overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#111215]">
      {/* Header */}
      <div className="flex items-center justify-between bg-[#0B0C0E] px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              softphone.callState === "connected"
                ? "bg-emerald-400 animate-pulse"
                : softphone.callState === "acw"
                  ? "bg-violet-400"
                  : "bg-indigo-400"
            )}
          />
          <div>
            <p className="text-xs font-semibold tracking-tight">CallSync WebRTC</p>
            <p className="font-mono text-[10px] tabular-nums text-zinc-400">
              {softphone.callState === "connected"
                ? `Connected • ${formatDuration(displayElapsedSec)}`
                : softphone.callState === "acw"
                  ? "After Call Work (ACW)"
                  : "Twilio SDK Ready • +918045681000"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Link
            to="/settings/telephony"
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            aria-label="Telephony & Softphone Settings"
            title="Telephony & Dialer Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </Link>
          <button
            onClick={() => toggleSoftphoneOpen(false)}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
            aria-label="Minimize softphone"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tabs: Dialpad | Active | Survey | Recent */}
      {!softphone.showDispositionModal && (
        <div className="grid grid-cols-4 border-b border-zinc-200/80 bg-zinc-50/70 p-1 text-[11px] font-medium dark:border-zinc-800 dark:bg-zinc-900">
          {(["dialpad", "active", "survey", "recent"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={cn(
                "rounded-md py-1.5 capitalize transition-colors cursor-pointer",
                effectiveTab === t
                  ? "bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
              )}
            >
              {t === "active" ? "Active" : t === "survey" ? "Survey" : t}
            </button>
          ))}
        </div>
      )}

      {/* Post-Call Disposition & Follow-up Scheduler */}
      {softphone.showDispositionModal ? (
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Call ended with {softphone.activeContactName}. Log disposition:</span>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Call Disposition
            </label>
            <select
              value={disposition}
              onChange={(e) => setDisposition(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              {customDispositions.map((d) => (
                <option key={d.id}>{d.label}</option>
              ))}
              <option>No Answer</option>
              <option>Not Interested</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Summary Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Requirements, budget, next action..."
              className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>

          <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 p-2.5 space-y-2 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
              <CalendarClock className="h-3.5 w-3.5 text-indigo-600" />
              Follow-Up Task (Optional)
            </div>
            <input
              value={followUpTitle}
              onChange={(e) => setFollowUpTitle(e.target.value)}
              placeholder={`Follow up with ${softphone.activeContactName}`}
              className="w-full rounded-md border border-zinc-200/80 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
            <input
              type="datetime-local"
              value={followUpAt}
              onChange={(e) => setFollowUpAt(e.target.value)}
              className="w-full rounded-md border border-zinc-200/80 bg-white px-2 py-1 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              size="sm"
              className="flex-1"
              onClick={() => {
                saveCallDisposition({
                  disposition,
                  notes,
                  followUpTitle: followUpTitle.trim() || undefined,
                  followUpAt: followUpTitle.trim() ? followUpAt : undefined,
                  surveyInterest,
                });
                setNotes("");
                setFollowUpTitle("");
                setActiveTab("dialpad");
              }}
            >
              Save &amp; Go Available
            </Button>
            <Button size="sm" variant="ghost" onClick={dismissDisposition}>
              Skip
            </Button>
          </div>
        </div>
      ) : effectiveTab === "active" ? (
        softphone.callState === "connected" ? (
          <div className="space-y-3 p-4">
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-center dark:border-emerald-900 dark:bg-emerald-950/40">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {softphone.activeContactName}
              </p>
              <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                {softphone.dialNumber}
              </p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatDuration(displayElapsedSec)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={toggleMute}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border py-2 text-[11px] font-medium cursor-pointer",
                  softphone.isMuted
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-zinc-200/80 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                )}
              >
                {softphone.isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {softphone.isMuted ? "Unmute" : "Mute"}
              </button>
              <button
                onClick={toggleHold}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border py-2 text-[11px] font-medium cursor-pointer",
                  softphone.isOnHold
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-zinc-200/80 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                )}
              >
                {softphone.isOnHold ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {softphone.isOnHold ? "Resume" : "Hold"}
              </button>
              <button
                onClick={() => setShowTransfer(!showTransfer)}
                className="flex flex-col items-center gap-1 rounded-lg border border-zinc-200/80 bg-white py-2 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
              >
                <ArrowRightLeft className="h-4 w-4" />
                Transfer
              </button>
            </div>

            {showTransfer && (
              <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 p-2 space-y-1 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-[10px] font-semibold uppercase text-zinc-500">
                  Transfer to Agent / Queue
                </p>
                <div className="flex flex-wrap gap-1">
                  {userGroups.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => {
                        setShowTransfer(false);
                        transferCall(g.name);
                      }}
                      className="rounded border border-zinc-200/80 bg-white px-2 py-1 text-[11px] hover:bg-indigo-50 dark:border-zinc-700 dark:bg-zinc-800 cursor-pointer"
                    >
                      {g.name}
                    </button>
                  ))}
                  {agents.slice(1, 4).map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setShowTransfer(false);
                        transferCall(a.full_name);
                      }}
                      className="rounded border border-zinc-200/80 bg-white px-2 py-1 text-[11px] hover:bg-indigo-50 dark:border-zinc-700 dark:bg-zinc-800 cursor-pointer"
                    >
                      {a.full_name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 p-2.5 space-y-1.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                <UserPlus className="h-3.5 w-3.5 text-indigo-600" />
                In-Call Quick Capture &amp; Notes
              </div>
              <select
                value={surveyInterest}
                onChange={(e) => setSurveyInterest(e.target.value)}
                className="w-full rounded-md border border-zinc-200/80 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option>Enterprise (25+ seats)</option>
                <option>Growth Plan (10-25 seats)</option>
                <option>WhatsApp Automation Add-on</option>
                <option>Support Escalation</option>
              </select>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Jot down quick call notes..."
                className="w-full rounded-md border border-zinc-200/80 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>

            <Button variant="danger" className="w-full" onClick={endSoftphoneCall}>
              <PhoneOff className="h-4 w-4" />
              End Call
            </Button>
          </div>
        ) : (
          <div className="p-6 text-center space-y-2">
            <Phone className="mx-auto h-6 w-6 text-zinc-400" />
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">No active call</p>
            <p className="text-[11px] text-zinc-500">
              Use the Dialpad or click Call on any Contact or Lead.
            </p>
          </div>
        )
      ) : effectiveTab === "survey" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const targetName = wfName.trim() || softphone.activeContactName || "In-Call Lead";
            const targetPhone = wfPhone.trim() || softphone.dialNumber || "+919820010099";
            submitInCallSurvey({
              fullName: targetName,
              phone: targetPhone,
              company: wfCompany.trim(),
              interest: surveyInterest,
              notes: wfNotes.trim(),
            });
            setWfName("");
            setWfPhone("");
            setWfCompany("");
            setWfNotes("");
          }}
          className="space-y-2.5 p-4 text-xs"
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
            In-Call Web Form / Lead Survey
          </p>
          <input
            value={wfName}
            onChange={(e) => setWfName(e.target.value)}
            placeholder={softphone.activeContactName || "Caller Full Name"}
            className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={wfPhone}
              onChange={(e) => setWfPhone(e.target.value)}
              placeholder={softphone.dialNumber || "+9198200..."}
              className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 font-mono dark:border-zinc-800 dark:bg-zinc-900"
            />
            <input
              value={wfCompany}
              onChange={(e) => setWfCompany(e.target.value)}
              placeholder="Company"
              className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <select
            value={surveyInterest}
            onChange={(e) => setSurveyInterest(e.target.value)}
            className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <option>Enterprise (25+ seats)</option>
            <option>Growth Plan (10-25 seats)</option>
            <option>WhatsApp Automation Add-on</option>
            <option>Support Escalation</option>
          </select>
          <textarea
            rows={2}
            value={wfNotes}
            onChange={(e) => setWfNotes(e.target.value)}
            placeholder="Captured survey answers..."
            className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900"
          />
          <Button type="submit" size="sm" className="w-full">
            Save In-Call Survey to CRM
          </Button>
        </form>
      ) : effectiveTab === "recent" ? (
        <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
          {calls.slice(0, 8).map((c) => {
            const contact = contacts.find((ct) => ct.id === c.contact_id);
            const num = c.direction === "inbound" ? c.from_number : c.to_number;
            return (
              <div
                key={c.id}
                className="flex items-center justify-between px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-900"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate flex items-center gap-1.5">
                    {c.status === "missed" ? (
                      <PhoneMissed className="h-3 w-3 text-rose-500 shrink-0" />
                    ) : c.direction === "inbound" ? (
                      <PhoneIncoming className="h-3 w-3 text-emerald-500 shrink-0" />
                    ) : (
                      <PhoneOutgoing className="h-3 w-3 text-indigo-500 shrink-0" />
                    )}
                    {contact?.full_name || num}
                  </p>
                  <p className="font-mono text-[10px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
                    <Clock className="h-2.5 w-2.5" />
                    {formatDuration(c.duration_sec)} • {formatRelativeTime(c.created_at)}
                  </p>
                </div>
                <button
                  onClick={() => startSoftphoneCall(num, contact?.id || null, contact?.full_name)}
                  className="rounded-md border border-zinc-200/80 px-2 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:border-zinc-700 cursor-pointer"
                >
                  Dial
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* Dialpad Tab */
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
            <input
              value={softphone.dialNumber}
              onChange={(e) => setDialNumber(e.target.value)}
              placeholder="+91 98200 10001"
              className="w-full bg-transparent font-mono text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100 focus:outline-none"
            />
            {softphone.dialNumber && (
              <button
                onClick={() => setDialNumber(softphone.dialNumber.slice(0, -1))}
                className="text-zinc-400 hover:text-zinc-600 cursor-pointer"
                aria-label="Backspace"
              >
                <Delete className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {DIAL_KEYS.map((k) => (
              <button
                key={k}
                onClick={() => setDialNumber(softphone.dialNumber + k)}
                className="rounded-lg border border-zinc-200/80 bg-white py-2 font-mono text-sm font-semibold text-zinc-800 hover:bg-zinc-50 active:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 cursor-pointer"
              >
                {k}
              </button>
            ))}
          </div>

          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
            onClick={() => {
              startSoftphoneCall(softphone.dialNumber || "+919820010001");
              setActiveTab("active");
            }}
          >
            <Phone className="h-4 w-4" />
            Call via WebRTC
          </Button>
        </div>
      )}
    </div>
  );
}
