"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Opens the shared demo account in one click. */
export function DemoButton({ className, variant }: { className?: string; variant?: "default" | "outline" }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="lg"
      variant={variant}
      className={className}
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
    </Button>
  );
}
