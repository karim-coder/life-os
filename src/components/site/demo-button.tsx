"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Opens the shared demo account in one click. */
export function DemoButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={cn("inline-flex h-12 items-center rounded-lg px-5 font-semibold disabled:opacity-60", className)}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const ok = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ demo: true }),
        }).then((r) => r.ok, () => false);
        // Copies without a demo send people to the normal sign-in page.
        window.location.href = ok ? "/app" : "/login";
      }}
    >
      {busy ? "Preparing the demo…" : "Try the demo"}
    </button>
  );
}
