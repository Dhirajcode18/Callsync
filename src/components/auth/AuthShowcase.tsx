"use client";

import React from "react";
import { CheckCircle2, MessageSquare, PhoneCall, Sparkles, TrendingUp } from "lucide-react";

export function AuthShowcase() {
  return (
    <div className="hidden lg:flex flex-col justify-between bg-[#0B0C0E] p-10 text-zinc-100 border-l border-zinc-800/80">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/callsync.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
          <span className="text-sm font-semibold tracking-tight">CallSync</span>
        </div>
        <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 font-mono text-[11px] text-zinc-400">
          AI-Native CallSync
        </span>
      </div>

      <div className="space-y-4 my-auto max-w-md mx-auto w-full">
        {/* Live Call Transcription Preview Card */}
        <div className="rounded-xl border border-zinc-800 bg-[#111215] p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Live Call • Aarav Sharma (Apex FinTech)</span>
            </div>
            <span className="font-mono text-xs tabular-nums text-zinc-400">02:41</span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            &ldquo;We have 45 sales reps across Mumbai and Bengaluru and need unified WhatsApp + WebRTC dialing.&rdquo;
          </p>
          <div className="flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-950/40 px-2.5 py-1.5 text-[11px] text-indigo-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Gemini AI: High-intent Enterprise fit • Sentiment: Positive</span>
          </div>
        </div>

        {/* Unified WhatsApp + Call Timeline Card */}
        <div className="rounded-xl border border-zinc-800 bg-[#111215] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-200 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
              Unified Customer 360° Timeline
            </span>
            <span className="text-[11px] text-zinc-500">Zero-Refresh Sync</span>
          </div>
          <div className="space-y-2 text-[11px]">
            <div className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-2">
              <span className="text-zinc-300">WhatsApp Cloud Reply Delivered</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-2">
              <span className="text-zinc-300">Razorpay Quote Link Paid</span>
              <span className="font-mono tabular-nums text-emerald-400">₹1,20,000</span>
            </div>
          </div>
        </div>

        {/* Pipeline Velocity Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-[#111215] p-3.5">
            <p className="text-[11px] text-zinc-400">Speed-to-Lead</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">8.4s</p>
            <p className="mt-0.5 text-[11px] text-emerald-400 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> 4.2x faster response
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#111215] p-3.5">
            <p className="text-[11px] text-zinc-400">Pipeline Velocity</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">₹28.4L</p>
            <p className="mt-0.5 text-[11px] text-indigo-400">Multi-tenant RLS active</p>
          </div>
        </div>
      </div>

      <p className="text-xs text-zinc-500">
        Strict multi-tenant PostgreSQL isolation • WebRTC Softphone • No-Code Automation
      </p>
    </div>
  );
}
