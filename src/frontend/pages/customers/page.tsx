"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import { MarketingShell } from "@/components/marketing/MarketingShell";

const STORIES = [
  {
    id: "apex",
    company: "Apex FinTech",
    segment: "B2B Sales",
    headline: "Cut speed-to-lead from 14 minutes to 8 seconds with Meta Lead Ads + WebRTC",
    metric: "+42% Demo Conversion",
    summary:
      "Apex FinTech connected Meta Lead Ads directly to CallSync webhooks, triggering instant round-robin agent assignment and automated WhatsApp confirmations.",
    quote: "Our SDRs never leave one browser tab. Calls, WhatsApp, and quotes live together.",
    person: "Aarav Sharma, VP Revenue",
  },
  {
    id: "nova",
    company: "Nova Retail",
    segment: "D2C & Retail",
    headline: "Recovered 28% of abandoned Shopify checkouts via WhatsApp Cloud workflows",
    metric: "4.8x Campaign ROAS",
    summary:
      "Nova Retail automated Shopify cart webhooks into CallSync segments and launched personalized WhatsApp template journeys with Razorpay payment links.",
    quote: "Having payment links write straight back to Customer 360° transformed repeat orders.",
    person: "Priya Nair, Head of Growth",
  },
  {
    id: "vanguard",
    company: "Vanguard Health",
    segment: "High-Velocity Support",
    headline: "Achieved 99.1% SLA adherence across 60 support agents with Sticky Routing",
    metric: "42s First Response",
    summary:
      "Using strictly_bind sticky agent routing and live Listen/Whisper coaching, Vanguard Health reduced repeat call transfers by 51%.",
    quote: "Managers coach new reps live without putting patients on hold.",
    person: "Ananya Verma, Director of CX",
  },
];

export default function CustomersPage() {
  const [filter, setFilter] = useState<"All" | "B2B Sales" | "D2C & Retail" | "High-Velocity Support">("All");
  const [activeStory, setActiveStory] = useState<(typeof STORIES)[number] | null>(null);

  const visible = filter === "All" ? STORIES : STORIES.filter((s) => s.segment === filter);

  return (
    <MarketingShell>
      <div className="mx-auto max-w-6xl px-5 py-16 space-y-10">
        <div className="space-y-3">
          <span className="font-mono text-[11px] uppercase text-indigo-600">[ CUSTOMERS ]</span>
          <h1 className="text-4xl font-bold tracking-tight">Built for teams that measure response in seconds.</h1>
          <div className="flex flex-wrap gap-2 pt-2">
            {(["All", "B2B Sales", "D2C & Retail", "High-Velocity Support"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                  filter === f
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "border-zinc-200/80 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-[#111215] dark:text-zinc-400"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {visible.map((story) => (
            <div
              key={story.id}
              className="rounded-2xl border border-zinc-200/80 bg-white p-6 flex flex-col justify-between space-y-5 dark:border-zinc-800 dark:bg-[#111215]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{story.company}</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {story.metric}
                  </span>
                </div>
                <h2 className="text-base font-bold leading-snug">{story.headline}</h2>
                <p className="text-xs text-zinc-500 leading-relaxed">{story.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveStory(story)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Read full case study <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {activeStory && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-zinc-950/45 backdrop-blur-[2px]"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="h-full w-full max-w-md bg-white p-6 shadow-2xl dark:bg-[#111215] flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase text-indigo-600">{activeStory.segment}</span>
                <button
                  type="button"
                  onClick={() => setActiveStory(null)}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h2 className="text-xl font-bold">{activeStory.company}</h2>
              <p className="font-mono text-lg font-semibold text-emerald-600">{activeStory.metric}</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {activeStory.summary}
              </p>
              <blockquote className="rounded-xl border border-zinc-200/80 bg-zinc-50 p-4 text-xs italic dark:border-zinc-800 dark:bg-zinc-900">
                &ldquo;{activeStory.quote}&rdquo;
                <footer className="mt-2 not-italic font-semibold text-zinc-500">
                  — {activeStory.person}
                </footer>
              </blockquote>
            </div>
            <Link
              to="/signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Sign up <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </MarketingShell>
  );
}
