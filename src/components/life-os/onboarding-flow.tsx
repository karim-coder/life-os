"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { api, useItems, useSession } from "@/lib/hooks";
import { notify } from "@/lib/toast";
import { Logo } from "./life-wheel";
import { QuickLine } from "./quick-line";

const SEEN = "lifeos-onboarded";

/** Shown once to an empty account. The fastest way to explain the app is to use it. */
export function OnboardingFlow() {
  const qc = useQueryClient();
  const { data: session } = useSession();
  const { data } = useItems({ status: "active,done,inbox" });
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<boolean | null>(null);
  const empty = data?.items.length === 0;

  // Decided once, when the first answer arrives; it stays open while you try it.
  if (open === null && data && session) setOpen(empty && !session.isDemo && !localStorage.getItem(SEEN));

  function close() {
    localStorage.setItem(SEEN, "1");
    setOpen(false);
  }

  return (
    <Dialog open={!!open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-left">
          <Logo className="mb-2 h-12 w-12" />
          <DialogTitle className="font-display text-2xl">Welcome{session?.name ? `, ${session.name.split(" ")[0]}` : ""}</DialogTitle>
          <DialogDescription className="text-base">
            Life OS keeps tasks, habits, notes, money and people in one place, sorted into eight parts of life. Try adding the first thing on your mind.
          </DialogDescription>
        </DialogHeader>
        <QuickLine placeholder="Call mum sunday 11am" />
        {!!data?.items.length && <p className="text-sm text-muted-foreground">Added “{data.items[0].title}”. Press ⌘K or Ctrl K to do that from anywhere.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {empty && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api("/api/seed", "POST");
                  await qc.invalidateQueries();
                  close();
                  notify.success("Sample data added", "You can erase it in Settings.");
                } catch (e) {
                  notify.error(e instanceof Error ? e.message : "Could not add sample data");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Adding…" : "Fill it with sample data"}
            </Button>
          )}
          <Button onClick={close}>{empty ? "Start empty" : "Open Life OS"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
