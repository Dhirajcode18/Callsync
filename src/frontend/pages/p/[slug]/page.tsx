"use client";

import React, { useState } from "react";
import { useParams } from "@/frontend/navigation";
import { Link } from "react-router-dom";
import { CheckCircle2, Sparkles } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Button, Card } from "@/components/ui/primitives";

export default function PublicLandingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "enterprise-demo";
  const { digitalAssets, addContact, addLead, leadStages, agents } = useRevOSStore();

  const page = digitalAssets.find((a) => a.asset_type === "landing_page" && a.slug === slug);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;

    const contact = addContact({
      segment_id: null,
      owner_id: agents[0]?.id || null,
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      company: company.trim() || null,
      is_customer: false,
      tags: ["landing-page", slug],
      custom_fields: { landing_page: slug },
    });

    addLead({
      contact_id: contact.id,
      stage_id: leadStages[0]?.id || "",
      assigned_to: agents[0]?.id || null,
      source: "website",
      deal_value: 75000,
      status: "open",
    });

    await fetch("/api/webhooks/leads/acme-revos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName,
        phone,
        email,
        company,
        source: "website",
        landing_page: slug,
      }),
    }).catch(() => {});

    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            CallSync • Acme Revenue Corp
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {page?.page_schema_json?.headline || "Unify CRM, Cloud Telephony & AI WhatsApp"}
          </h1>
          <p className="text-sm text-slate-600">
            {page?.page_schema_json?.subheadline ||
              "Fill out your details below to book a tailored walkthrough."}
          </p>
        </div>

        <Card className="p-6">
          {submitted ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Thank you! Your request has been routed.
              </h2>
              <p className="text-xs text-slate-600">
                A CallSync specialist will reach out via WhatsApp and phone momentarily.
              </p>
              <Link
                to="/crm/leads"
                className="inline-block text-xs font-semibold text-indigo-600 hover:underline"
              >
                View Lead in CRM Pipeline →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Riya Sharma"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919820055555"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="riya@company.com"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme FinTech"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <Button type="submit" size="lg" className="w-full">
                {page?.page_schema_json?.ctaText || "Book My Live Demo"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
