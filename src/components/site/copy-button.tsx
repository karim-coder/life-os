"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return (
    <button
      type="button"
      onClick={async () => {
        setState(await navigator.clipboard.writeText(text).then(() => "done" as const, () => "failed" as const));
        setTimeout(() => setState("idle"), 2000);
      }}
      className={cn("inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium", className)}
    >
      {state === "done" ? <Check className="size-4" /> : <Copy className="size-4" />}
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Select and copy" : label}</span>
    </button>
  );
}
