"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useRouter, useSearchParams } from "@/frontend/navigation";
import { z } from "zod";
import { Eye, EyeOff, Loader2, Lock, Mail, Sparkles } from "lucide-react";
import { openVoiceTest, signInAsDemoAdmin, signInWithSession } from "@/lib/auth/client-session";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { Button } from "@/components/ui/primitives";

const LoginSchema = z.object({
  email: z.string().email("Enter a valid work email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(searchParams.get("recover") === "1");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [demo,setDemo]=useState(false);
  const [voiceTest,setVoiceTest]=useState(false);
  React.useEffect(()=>{
    fetch("/api/auth").then(r=>r.json()).then(info=>{
      setDemo(info.demo===true);
      setVoiceTest(info.voiceTest===true);
    }).catch(()=>{});
  },[]);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = LoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const next: { email?: string; password?: string } = {};
      parsed.error.issues.forEach((issue) => {
        if (issue.path[0] === "email") next.email = issue.message;
        if (issue.path[0] === "password") next.password = issue.message;
      });
      setErrors(next);
      return;
    }

    setLoading(true);
    const res = await signInWithSession({ email, password, rememberMe }).catch(()=>({ok:false as const,error:"Could not sign in. Try again."}));
    setLoading(false);

    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    router.push(res.portal ? "/client" : res.session.role==="agent" ? "/dashboard/agent" : "/dashboard");
  };

  const handleDemoAdminSignIn = () => {
    signInAsDemoAdmin();
    router.push("/dashboard");
  };

  const requestPasswordReset = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    setRecoveryMessage("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRecoveryMessage(result.message);
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : "Could not request a password reset." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#FAFAFA] dark:bg-[#0B0C0E]">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-sm space-y-6">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <img src="/callsync.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
              <span className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                CallSync
              </span>
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              Sign in to CallSync
            </h1>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Enter your workspace email and password.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111215] space-y-4">
            {voiceTest && <button type="button" disabled={loading}
              className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              onClick={() => {
                setLoading(true);
                openVoiceTest().catch(() => {
                  setLoading(false);
                  setErrors({form:"Could not open the local test workspace."});
                });
              }}>
              Open Agent Studio as test user
            </button>}
            {demo && <>
            <button
              type="button"
              onClick={handleDemoAdminSignIn}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Demo Admin Sign In (Instant Access)
            </button>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-zinc-200/80 dark:border-zinc-800" />
              <span className="mx-3 shrink text-[11px] uppercase text-zinc-400">or email</span>
              <div className="flex-grow border-t border-zinc-200/80 dark:border-zinc-800" />
            </div>

            </>}
            {errors.form && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errors.form}
              </div>
            )}

            {forgotOpen ? (
              <form onSubmit={requestPasswordReset} className="space-y-3 text-sm">
                <h2 className="font-semibold">Reset your password</h2>
                <p>Enter your workspace or client email. The link works once and expires in 30 minutes.</p>
                <label className="block">
                  Account email
                  <input required type="email" autoComplete="email" maxLength={254}
                    value={email} onChange={(event) => setEmail(event.target.value)}
                    className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2" />
                </label>
                {recoveryMessage && <p role="status">{recoveryMessage}</p>}
                <div className="flex gap-2">
                  <Button type="submit" disabled={loading}>Send reset link</Button>
                  <Button type="button" variant="outline" onClick={() => { setErrors({}); setForgotOpen(false); }}>Back to sign in</Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="w-full rounded-lg border border-zinc-200/80 bg-white pl-8 pr-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  {errors.email && <p className="mt-1 text-[11px] text-rose-600">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type={showPwd ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-zinc-200/80 bg-white pl-8 pr-9 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1 text-[11px] text-rose-600">{errors.password}</p>}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {

                      setErrors({});
                      setRecoveryMessage("");
                      setForgotOpen(true);
                    }}
                    className="font-medium text-indigo-600 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Sign in
                </Button>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-zinc-500">
            Clients sign in through the portal link shared by their organization.
          </p>
          <p className="text-center text-xs text-zinc-500">
            New to CallSync?{" "}
            <Link to="/signup" className="font-semibold text-indigo-600 hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>

      <AuthShowcase />
    </div>
  );
}
