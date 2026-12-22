"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NAV } from "@/lib/routes";
import { isShortcut } from "@/lib/shortcut";

const GROUPS: [string, [string[], string][]][] = [
  ["Anywhere", [
    [["⌘ K"], "Quick add"],
    [["⌘ P"], "Command palette"],
    [["/"], "Search"],
    [["?"], "This list"],
  ]],
  ["In quick add", [
    [["Enter"], "Save to inbox"],
    [["⌘ Enter"], "Add straight away"],
    [["Alt 1–6"], "Choose a type"],
  ]],
  ["Go to", NAV.map((n) => [["G", n.hotkey.toUpperCase()], n.name])],
];
const WORDS = [
  ["tomorrow 9am, friday, 14 july, in 3 days", "Sets the due date"],
  ["!low !medium !high !urgent", "Sets the priority"],
  ["#home", "Adds a tag"],
  ["every day, every monday, every month", "Makes it repeat"],
];

export function ShortcutsHelp() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === "?" && isShortcut(e)) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Keyboard shortcuts</DialogTitle>
          <DialogDescription>Use Ctrl instead of ⌘ on Windows and Linux.</DialogDescription>
        </DialogHeader>
        <div className="gap-8 sm:columns-2">
          {GROUPS.map(([title, rows]) => (
            <section key={title} className="mb-5 break-inside-avoid">
              <h3 className="mb-1 text-sm font-semibold">{title}</h3>
              <dl>
                {rows.map(([keys, desc]) => (
                  <div key={desc} className="flex items-center justify-between py-1 text-sm">
                    <dt className="text-muted-foreground">{desc}</dt>
                    <dd className="flex gap-1">{keys.map((k) => <kbd key={k} className="rounded border border-border bg-muted px-1.5 py-0.5 text-xs">{k}</kbd>)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <section className="break-inside-avoid">
            <h3 className="mb-1 text-sm font-semibold">Words quick add understands</h3>
            {WORDS.map(([words, desc]) => <p key={words} className="py-1 text-sm"><span className="font-medium">{words}</span><br /><span className="text-muted-foreground">{desc}</span></p>)}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
