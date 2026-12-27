"use client";
import {useClientSession,type ClientSession} from "@/lib/auth/client-session";
import { phoneHint, validOnboardingPhone } from "@/lib/onboarding-phone";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "@/frontend/navigation";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  GitMerge,
  Loader2,
  Mail,
  MessageSquare,
  PhoneCall,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { InvitationDelivery } from "@/lib/workspace-invitations";
import {
  channelConfigurationLabels,
  onboardingChannelNames,
  type OnboardingChannel,
  type OnboardingChannels,
} from "@/lib/onboarding-channels";

const PRESET_STAGES = [
  { name: "New Lead", color: "#4F46E5", is_closed_won: false, status_type: "open" as const },
  { name: "Contacted", color: "#0EA5E9", is_closed_won: false, status_type: "open" as const },
  { name: "Demo / Proposal", color: "#F59E0B", is_closed_won: false, status_type: "open" as const },
  { name: "Won", color: "#10B981", is_closed_won: true, status_type: "won" as const },
  { name: "Lost", color: "#F43F5E", is_closed_won: false, status_type: "lost" as const },
];

const STEPS_META = [
  { num: 1, description: "Confirm your organization details and enter your contact number.", title: "Workspace & Role", eta: "~30 sec", icon: Building2 },
  { num: 2, description: "Choose the stages your team uses to track leads.", title: "Pipeline Stages", eta: "~30 sec", icon: GitMerge },
  { num: 3, description: "Invite teammates and choose their roles.", title: "Team Invites", eta: "~45 sec", icon: Users },
  { num: 4, description: "Select the channels your team plans to use.", title: "Connect Channels", eta: "~1 min", icon: MessageSquare },
  { num: 5, description: "Import contacts or copy your webhook before launching.", title: "Import / Webhook", eta: "~45 sec", icon: FileSpreadsheet },
] as const;

type SetupResult = {
  invitations?: { email: string; role: string; link: string; delivery: InvitationDelivery }[];
  importResult?: { totalRows: number; inserted: number; updated: number; skipped: number; failed: number } | null;
  channels?: OnboardingChannels;
};

function OnboardingWizardInner({session}:{session:ClientSession|null}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedStep = Number(searchParams.get("step") || 1);
  const initialStep = Number.isInteger(requestedStep) ? Math.min(5, Math.max(1, requestedStep)) : 1;
  const liveWorkspace = session?.mode === "postgres";

  const {
    organization,
    onboardingProgress,
    updateOrganizationIdentity,
    setLeadStagesList,
    completeOnboardingStep,
    skipOnboardingStep,
    setOnboardingChannels,
    showToast,
  } = useRevOSStore();

  const [step, setStep] = useState<number>(initialStep);

  // Step 1: Workspace and Organization Admin
  const [demoOrgName, setOrgName] = useState(session?.companyName || organization.name || "Acme Revenue Corp");
  const [demoOrgSlug, setOrgSlug] = useState(session?.companyName?.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || organization.slug || "acme-revos");
  const orgName = liveWorkspace ? organization.name : demoOrgName;
  const orgSlug = liveWorkspace ? organization.slug : demoOrgSlug;
  const [fullName, setFullName] = useState(session?.fullName || "Arjun Kapoor");
  const [roleSelection] = useState<"super_admin">("super_admin");
  const [phone, setPhone] = useState(session?.mode==="postgres" ? "" : "+919810011001");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneValid = validOnboardingPhone(phone);
  const phoneInvalid = !phoneValid && (phoneTouched || phone.length > 0);

  // Step 2: Pipeline Stages
  const [stages, setStages] = useState(PRESET_STAGES);
  const [newStageName, setNewStageName] = useState("");

  // Step 3: Team Invites
  const [invites, setInvites] = useState<
    Array<{ email: string; role: "manager" | "agent" }>
  >([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"manager" | "agent">("agent");

  // Step 4: Channels (Optional)
  const [channels, setChannels] = useState(onboardingProgress.connectedChannels);
  const [requestedChannels, setRequestedChannels] = useState<OnboardingChannel[]>([]);
  const [voiceDidInput, setVoiceDidInput] = useState("+918045681000");

  // Step 5: CSV Upload or Webhook
  const [contactFile, setContactFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SetupResult | null>(null);

  const webhookPath = `/api/webhooks/leads/${orgSlug || "your-workspace"}`;

  const handleOrgNameChange = (val: string) => {
    setOrgName(val);
    setOrgSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "my-workspace"
    );
  };

  const checkPhone = () => {
    if (phoneValid) return true;
    setPhoneTouched(true);
    setStep(1);
    setError(null);
    return false;
  };

  const handleStep1Continue = () => {
    if (!checkPhone()) return;
    if (fullName.trim().length < 2 || (!liveWorkspace && (orgName.trim().length < 2 ||
        orgSlug.trim().length < 2 || orgSlug.trim().length > 60 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(orgSlug.trim())))) {
      setError("Enter your company name, name, phone number, and a slug using lowercase letters, numbers, and hyphens.");
      return;
    }
    setError(null);
    if (!liveWorkspace) updateOrganizationIdentity(orgName.trim() || "CallSync Workspace", orgSlug.trim() || "acme");
    completeOnboardingStep(1);
    setStep(2);
  };

  const handleStep2Save = () => {
    if (!liveWorkspace) setLeadStagesList(
      stages.map((st, idx) => ({
        id: `stg-onb-${idx + 1}`,
        org_id: organization.id,
        name: st.name,
        color: st.color,
        sort_order: idx + 1,
        is_closed_won: st.is_closed_won,
        status_type: st.status_type,
      }))
    );
    completeOnboardingStep(2);
    setStep(3);
  };

  const handleStep3Save = () => {
    if (inviteEmail.trim()) {
      setError("Add the email to the invitation list or clear the field before continuing.");
      return;
    }
    setError(null);
    completeOnboardingStep(3);
    setStep(4);
  };

  const handleStep4Save = () => {
    if (!liveWorkspace) setOnboardingChannels(channels);
    completeOnboardingStep(4);
    setStep(5);
  };

  const handleSkipCurrent = () => {
    setError(null);
    if (step === 3) {
      setInvites([]);
      setInviteEmail("");
    }
    if (step === 4) setRequestedChannels([]);
    skipOnboardingStep(step);
    if (step < 5) {
      setStep(step + 1);
    } else {
      handleLaunch(true);
    }
  };

  const handleLaunch = async (skippedLast = false) => {
    if (submitting || !checkPhone()) return;
    setSubmitting(true);
    setError(null);
    try {
      const contacts = !skippedLast && contactFile
        ? {fileName: contactFile.name, csv: await contactFile.text()}
        : undefined;
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgName,
          orgSlug,
          fullName,
          phone,
          invites: liveWorkspace ? invites : [],
          stages,
          contacts,
          channels: liveWorkspace ? requestedChannels : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Onboarding failed");
        return;
      }
      if (!skippedLast) completeOnboardingStep(5);
      if(json.mode==="demo") document.cookie = "businessos_demo=1; path=/; max-age=604800; SameSite=Lax";
      setResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your setup.");
    } finally {
      setSubmitting(false);
    }
  };

  const moveStage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= stages.length) return;
    const copy = [...stages];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setStages(copy);
  };

  if (result) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <Card className="space-y-5 p-6">
          <h1 className="text-2xl font-semibold">Your workspace is ready</h1>
          {result.channels && Object.keys(result.channels).length > 0 && (
            <section className="space-y-2 text-sm">
              <h2 className="font-semibold">Saved channel selections</h2>
              <p>These preferences record the channels you plan to configure. Setup checks server settings here.</p>
              <ul>
                {Object.entries(result.channels).map(([channel, status]) => (
                  <li key={channel}>{onboardingChannelNames[channel as OnboardingChannel]} · {channelConfigurationLabels[status]}</li>
                ))}
              </ul>
            </section>
          )}
          {result.importResult && (
            <p role="status">
              {result.importResult.totalRows} rows processed · {result.importResult.inserted} added · {result.importResult.updated} updated · {result.importResult.skipped} skipped · {result.importResult.failed} failed
            </p>
          )}
          {!!result.invitations?.length && (
            <section className="space-y-3">
              <h2 className="font-semibold">Teammate invitations</h2>
              <p className="text-sm">Recipients accept from the email and choose a password. Each link can be used once and expires after seven days.</p>
              {result.invitations.map(({email, role, link, delivery}) => {
                const url = new URL(link, window.location.origin).href;
                return (
                  <div key={email} className="space-y-2">
                    <label className="block text-sm">
                      {email} · {role === "manager" ? "Manager" : "Agent"}
                      <input className="mt-1 w-full rounded-lg border bg-transparent p-2" value={url} readOnly onFocus={(event) => event.target.select()} />
                    </label>
                    <p className="text-xs" role="status">{delivery === "sent"
                      ? "Invitation submitted to the email provider."
                      : delivery === "unconfigured"
                        ? "Email needs a verified sender and a public workspace URL."
                        : delivery === "test_recipient_only"
                          ? "Email not sent. CallSync is limited to the configured test inbox. Local links work only on this computer."
                          : "The email provider did not confirm the send."}</p>
                    <Button type="button" size="sm" variant="outline" onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(url);
                        showToast("Copied invitation link");
                      } catch {
                        showToast("Select the link to copy it manually");
                      }
                    }}>Copy invitation link</Button>
                  </div>
                );
              })}
            </section>
          )}
          <Button onClick={() => {
            if (liveWorkspace) window.location.assign("/dashboard");
            else router.push("/dashboard");
          }}>Open Dashboard</Button>
        </Card>
      </main>
    );
  }

  const meta = STEPS_META[step - 1];

  return (
    <main className="min-h-screen bg-[#f5f6fa] px-3 py-5 text-zinc-950 sm:px-6 md:py-12 dark:bg-[#0b0c0e] dark:text-zinc-50">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex items-center gap-3 px-1">
          <img src="/callsync.png" alt="" className="size-9 object-contain" />
          <span className="text-xl font-bold tracking-tight">CallSync</span>
          <span className="border-l border-zinc-300 pl-3 text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">Workspace setup</span>
        </header>
        <div className="grid items-start gap-4 md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-6">
          <nav aria-label="Setup steps" className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm md:sticky md:top-6 md:p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="px-2 pb-4 pt-1 md:py-3">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Setup progress</span>
                <span className="text-xs text-indigo-600 dark:text-indigo-300">{step} of {STEPS_META.length}</span>
              </div>
              <div className="mt-3 flex gap-1" aria-hidden="true">
                {STEPS_META.map(item => <span key={item.num} className={`h-1 flex-1 rounded-full ${item.num <= step ? "bg-indigo-600" : "bg-zinc-100 dark:bg-zinc-800"}`}/>)}
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1 md:mt-3 md:grid-cols-1 md:gap-2">
              {STEPS_META.map(item => {
                const active = step === item.num;
                const done = onboardingProgress.completedSteps.includes(item.num);
                const skipped = onboardingProgress.skippedSteps.includes(item.num);
                const Icon = done && !active ? Check : item.icon;
                return (
                  <button key={item.num} type="button" disabled={submitting}
                    aria-current={active ? "step" : undefined}
                    aria-label={`${item.num}. ${item.title}${active ? "" : done ? ", completed" : skipped ? ", skipped" : ""}`}
                    onClick={() => {
                      if (item.num !== 1 && !checkPhone()) return;
                      setError(null);
                      setStep(item.num);
                    }}
                    className={`flex items-center justify-center gap-3 rounded-xl py-2 text-left transition-colors md:justify-start md:px-3 md:py-3 ${active
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:ring-indigo-800"
                      : "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"}`}>
                    <span className={`grid size-9 shrink-0 place-items-center rounded-full ${active ? "bg-indigo-600 text-white" : done
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-zinc-100 dark:bg-zinc-800"}`}>
                      <Icon className="size-4" aria-hidden="true"/>
                    </span>
                    <span className="hidden md:block">
                      <span className="block text-sm font-semibold">{item.title}</span>
                      <span className="mt-0.5 block text-xs">{active ? "In progress" : done ? "Completed" : skipped ? "Skipped" : item.eta}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
          <section aria-labelledby="setup-title" className="min-w-0 space-y-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7 lg:p-9 dark:border-zinc-800 dark:bg-zinc-900 [&_input]:min-w-0 [&_input]:focus-visible:outline-indigo-500">
            <header aria-live="polite" className="border-b border-zinc-100 pb-5 dark:border-zinc-800">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-300">Step {step} of {STEPS_META.length}</p>
              <h1 id="setup-title" className="mt-2 text-2xl font-bold tracking-tight">{meta.title}</h1>
              <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{meta.description}</p>
            </header>
          {error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {/* STEP 1: Workspace & Pick Your Role */}
          {step === 1 && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-medium mb-1">Company Name</label>
                  <input
                    value={orgName}
                    readOnly={liveWorkspace}
                    onChange={(e) => handleOrgNameChange(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Workspace URL Slug</label>
                  <input
                    value={orgSlug}
                    readOnly={liveWorkspace}
                    onChange={(e) => setOrgSlug(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div>
                  <label className="block font-medium mb-1">Your Name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label htmlFor="workspace-phone" className="block font-medium mb-1">Phone Number</label>
                  <input
                    id="workspace-phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    aria-invalid={phoneInvalid}
                    aria-describedby="phone-hint"
                    onBlur={() => setPhoneTouched(true)}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono aria-invalid:border-rose-500 dark:border-zinc-800 dark:bg-zinc-900 dark:aria-invalid:border-rose-400"
                  />
                  <p id="phone-hint" aria-live="polite" className={phoneInvalid ? "mt-1 text-xs text-rose-600 dark:text-rose-400" : "mt-1 text-xs text-zinc-500"}>
                    {phoneInvalid && !phone.trim() ? "Phone number is required." : phoneHint}
                  </p>
                </div>
                <div>
                  <label className="block font-medium mb-1">Primary Role</label>
                  <select
                    value={roleSelection}
                    disabled
                    className="w-full rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 font-semibold dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <option value="super_admin">Organization Admin</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex flex-wrap items-center justify-between gap-2 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div>
                  <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Lead webhook URL after launch
                  </p>
                  <p className="mt-0.5 break-all font-mono text-xs text-indigo-700 dark:text-indigo-300">
                    POST {webhookPath}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.origin + webhookPath);
                    showToast("Copied Lead Webhook URL");
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Webhook
                </Button>
              </div>

              <div className="flex justify-end border-t border-zinc-100 pt-5 dark:border-zinc-800">
                <Button onClick={handleStep1Continue}>Continue to Pipeline Stages →</Button>
              </div>
            </div>
          )}

          {/* STEP 2: Set Up Your Sales Pipeline Stages */}
          {step === 2 && (
            <div className="space-y-4 text-xs">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Live Pipeline Preview Bar
                </p>
                <div className="flex flex-wrap gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  {stages.map((st, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 font-semibold shadow-2xs dark:border-zinc-700 dark:bg-zinc-800"
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.color }} />
                      {idx + 1}. {st.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {stages.map((st, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800"
                  >
                    <input
                      type="color"
                      value={st.color}
                      onChange={(e) =>
                        setStages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, color: e.target.value } : item))
                        )
                      }
                      className="h-6 w-6 rounded border-0 cursor-pointer"
                    />
                    <input
                      value={st.name}
                      onChange={(e) =>
                        setStages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      className="flex-1 bg-transparent font-medium focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => moveStage(idx, -1)}
                      disabled={idx === 0}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStage(idx, 1)}
                      disabled={idx === stages.length - 1}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    {stages.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setStages((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                  placeholder="Add custom stage name..."
                  className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => {
                    if (!newStageName.trim()) return;
                    setStages((prev) => [
                      ...prev,
                      { name: newStageName.trim(), color: "#8B5CF6", is_closed_won: false, status_type: "open" },
                    ]);
                    setNewStageName("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Stage
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                <Button variant="ghost" type="button" onClick={handleSkipCurrent}>
                  Skip for now — I&apos;ll finish later
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" type="button" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button onClick={handleStep2Save}>Save Stages &amp; Continue →</Button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Invite Team & Assign Roles */}
          {step === 3 && (
            <div className="space-y-4 text-xs">
              {liveWorkspace ? <>
              <p>Choose a role for each teammate. Their invitation links will be ready after you launch.</p>

              <div className="flex gap-2">
                <input
                  type="email"
                  aria-label="Teammate email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@company.com"
                  className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                />
                <select
                  aria-label="Teammate role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as "manager" | "agent")}
                  className="rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <option value="manager">Manager</option>
                  <option value="agent">Agent</option>
                </select>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const email = inviteEmail.trim().toLowerCase();
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
                      setError("Enter a valid teammate email.");
                      return;
                    }
                    if (email === session?.email || invites.some((invite) => invite.email === email) || invites.length >= 20) {
                      setError("Add up to 20 different teammate emails.");
                      return;
                    }
                    setInvites((prev) => [...prev, { email, role: inviteRole }]);
                    setInviteEmail("");
                    setError(null);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add teammate
                </Button>
              </div>

              <div className="space-y-1.5">
                {invites.length === 0 ? (
                  <p className="text-zinc-500">No teammates added yet.</p>
                ) : (
                  invites.map((inv, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{inv.email}</span>
                        <Badge tone="indigo">{inv.role}</Badge>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInvites((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
              </> : <p>Teammate invitations require a workspace with PostgreSQL.</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                <Button variant="ghost" type="button" onClick={handleSkipCurrent}>
                  Skip for now — I&apos;ll finish later
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" type="button" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button onClick={handleStep3Save}>Save Team &amp; Continue →</Button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Connect Channels (Optional Now) */}
          {step === 4 && (
            <div className="space-y-4 text-xs">
              {liveWorkspace ? (
                <fieldset className="space-y-3">
                  <legend className="font-semibold">Channels to set up for this workspace</legend>
                  <p>Select the channels you plan to use. CallSync saves your choices and checks server configuration when you launch.</p>
                  {(Object.keys(onboardingChannelNames) as OnboardingChannel[]).map((channel) => (
                    <label key={channel} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={requestedChannels.includes(channel)}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setRequestedChannels((current) => checked
                            ? [...current, channel]
                            : current.filter((value) => value !== channel));
                        }}
                      />
                      {onboardingChannelNames[channel]}
                    </label>
                  ))}
                </fieldset>
              ) : <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    key: "voice" as const,
                    title: "Voice / DID Number",
                    desc: `Virtual DID: ${voiceDidInput} (WebRTC Softphone)`,
                    icon: PhoneCall,
                  },
                  {
                    key: "whatsapp" as const,
                    title: "WhatsApp Cloud API",
                    desc: "Graph API v27 templates + shared inbox",
                    icon: MessageSquare,
                  },
                  {
                    key: "emailSms" as const,
                    title: "Email SMTP & DLT SMS",
                    desc: "Resend SMTP + MSG91 transactional gateway",
                    icon: Mail,
                  },
                  {
                    key: "demoMode" as const,
                    title: "Use Sample Data / Demo Mode",
                    desc: "Explore CallSync immediately with rich sample data",
                    icon: Sparkles,
                  },
                ].map((ch) => {
                  const Icon = ch.icon;
                  const active = channels[ch.key];
                  return (
                    <button
                      key={ch.key}
                      type="button"
                      onClick={() => setChannels((prev) => ({ ...prev, [ch.key]: !prev[ch.key] }))}
                      className={`rounded-xl border p-4 text-left space-y-2 cursor-pointer transition-colors ${
                        active
                          ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30"
                          : "border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-semibold">
                          <Icon className="h-4 w-4 text-indigo-600" />
                          <span>{ch.title}</span>
                        </div>
                        <Badge tone={active ? "emerald" : "slate"}>
                          {active ? "Selected" : "Setup Later"}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-zinc-500">{ch.desc}</p>
                    </button>
                  );
                })}
              </div>

              {channels.voice && (
                <div>
                  <label className="block font-medium mb-1">Primary DID Number</label>
                  <input
                    value={voiceDidInput}
                    onChange={(e) => setVoiceDidInput(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </div>
              )}
              </>}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                <Button variant="ghost" type="button" onClick={handleSkipCurrent}>
                  Skip for now — I&apos;ll finish later
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" type="button" onClick={() => setStep(3)}>
                    Back
                  </Button>
                  <Button onClick={handleStep4Save}>Continue to Import / Webhook →</Button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Import Contacts or Grab Your Lead Webhook */}
          {step === 5 && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-200/80 p-4 space-y-3 dark:border-zinc-800">
                  <div className="flex items-center gap-2 font-semibold">
                    <Upload className="h-4 w-4 text-indigo-600" />
                    <span>Upload CSV of Leads / Contacts</span>
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    Columns: <code>Name, Phone, Email, Company</code>
                  </p>
                  <input
                    type="file"
                    aria-label="Contact CSV"
                    accept=".csv,text/csv"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      if (file && file.size > 256_000) {
                        setError("Choose a CSV smaller than 256 KB.");
                        setContactFile(null);
                        event.target.value = "";
                        return;
                      }
                      setError(null);
                      setContactFile(file);
                    }}
                    className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-2 text-[11px] dark:border-zinc-800 dark:bg-zinc-900"
                  />
                  {contactFile && <p role="status">{contactFile.name} will be imported when you launch.</p>}
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <p className="font-semibold">Your Lead Ingestion Webhook URL</p>
                  <p className="text-[11px] text-zinc-500">
                    Paste into website forms, Meta Lead Ads, IndiaMART, Justdial, or Shopify.
                  </p>
                  <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 font-mono text-[11px] truncate dark:border-zinc-700 dark:bg-zinc-800">
                    POST {webhookPath}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(window.location.origin + webhookPath);
                      showToast("Copied Lead Webhook URL");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Lead Webhook URL
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                <Button variant="ghost" type="button" onClick={handleSkipCurrent}>
                  Skip for now — I&apos;ll finish later
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" type="button" onClick={() => setStep(4)}>
                    Back
                  </Button>
                  <Button onClick={() => handleLaunch(false)} disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Launching...
                      </>
                    ) : (
                      <>
                        <Rocket className="h-3.5 w-3.5" />
                        Launch CallSync
                        <Check className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function OnboardingWizardPage() {
  const session=useClientSession();
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-zinc-500">Loading CallSync Setup...</div>}>
      <OnboardingWizardInner key={session?.userId} session={session} />
    </Suspense>
  );
}
