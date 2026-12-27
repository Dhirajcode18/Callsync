"use client";

import React from "react";
import { useRouter } from "@/frontend/navigation";
import { Play } from "lucide-react";

export function DemoEntryButton({ label = "Continue in Demo Mode" }: { label?: string }) {
  const router = useRouter();

  const enterDemo = () => {
    document.cookie = "businessos_demo=1; path=/; max-age=604800; SameSite=Lax";
    router.push("/dashboard");
  };

  return (
    <button
      type="button"
      onClick={enterDemo}
      className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/80 px-4 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 cursor-pointer"
    >
      <Play className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
