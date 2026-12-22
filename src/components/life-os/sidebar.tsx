"use client";

import { useState } from "react";
import { useLifeOS } from "@/store/life-os";
import { api, useSession, useStats } from "@/lib/hooks";
import { NAV, toPath, type ViewKey } from "@/lib/routes";
import { DOMAINS } from "@/lib/constants";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { Logo } from "./life-wheel";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const GROUPS = [...new Set(NAV.map((n) => n.group))];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const view = useLifeOS((s) => s.view);
  const setView = useLifeOS((s) => s.setView);
  const { data: stats } = useStats();
  const { data: session } = useSession();

  // Real links, so they can be opened in a new tab or copied.
  const link = (key: ViewKey, children: React.ReactNode) => (
    <a
      key={key}
      href={toPath({ view: key, selectedProjectId: null, journalEditId: null, itemDetailId: null })}
      aria-current={view === key ? "page" : undefined}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        setView(key);
        onNavigate?.();
      }}
      className={cn(
        "flex min-h-8 items-center gap-2.5 rounded-md px-2.5 py-1 text-sm",
        view === key ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
      )}
    >
      {children}
    </a>
  );

  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
        <Logo />
        <span className="font-display text-lg font-semibold tracking-tight">Life OS</span>
      </div>

      <nav aria-label="Main" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2 py-2">
        {GROUPS.map((group) => (
          <div key={group}>
            <p className="mb-1 px-2.5 text-xs text-muted-foreground">{group}</p>
            {NAV.filter((n) => n.group === group).map((n) =>
              link(n.key, (
                <>
                  <Icon name={n.icon} className={cn("shrink-0", view === n.key && "text-primary")} />
                  <span className="flex-1">{n.name}</span>
                  {n.key === "inbox" && stats?.inboxCount > 0 && (
                    <span className="rounded bg-now-fill px-1.5 text-xs font-medium tabular-nums text-black" aria-label={`${stats.inboxCount} to sort`}>
                      {stats.inboxCount}
                    </span>
                  )}
                </>
              )),
            )}
          </div>
        ))}
        <div>
          <p className="mb-1 px-2.5 text-xs text-muted-foreground">Life domains</p>
          {DOMAINS.map((d) =>
            link(d.key, (
              <>
                <span className="mx-[3px] size-2.5 shrink-0 rounded-[3px]" style={{ background: d.color }} />
                <span className="flex-1">{d.name}</span>
              </>
            )),
          )}
        </div>
      </nav>

      <div className="shrink-0 border-t border-border p-2">
        {session?.email && <p className="truncate px-2.5 pb-1 pt-0.5 text-xs text-muted-foreground">{session.isDemo ? "Shared demo" : session.email}</p>}
        {link("settings", <><Icon name="Settings" className="shrink-0" /> Settings</>)}
        <button
          onClick={async () => {
            try {
              await api("/api/auth/logout", "POST");
              window.location.href = "/login";
            } catch {
              notify.error("Could not sign out. Check your connection.");
            }
          }}
          className="flex min-h-8 w-full items-center gap-2.5 rounded-md px-2.5 py-1 text-sm text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        >
          <Icon name="LogOut" className="shrink-0" /> {session?.isDemo ? "Leave the demo" : "Sign out"}
        </button>
      </div>
    </>
  );
}

const TABS = [
  { key: "dashboard", name: "Today", icon: "Sun" },
  { key: "tasks", name: "Tasks", icon: "ListChecks" },
  { key: "habits", name: "Habits", icon: "Repeat" },
] as const;

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const { view, setView, setQuickCaptureOpen } = useLifeOS();
  const tab = "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs";

  return (
    <>
      <aside className="hidden h-full w-60 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        <SidebarContent />
      </aside>

      {/* Phones get the four places people go most, within reach of a thumb. */}
      <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden">
        {TABS.slice(0, 2).map((t) => (
          <button key={t.key} onClick={() => setView(t.key)} aria-current={view === t.key ? "page" : undefined} className={cn(tab, view === t.key ? "text-primary" : "text-muted-foreground")}>
            <Icon name={t.icon} className="h-5 w-5" /> {t.name}
          </button>
        ))}
        <button onClick={() => setQuickCaptureOpen(true)} className={cn(tab, "text-foreground")}>
          <span className="flex h-5 w-9 items-center justify-center rounded bg-primary text-primary-foreground"><Icon name="Plus" /></span> Add
        </button>
        {TABS.slice(2).map((t) => (
          <button key={t.key} onClick={() => setView(t.key)} aria-current={view === t.key ? "page" : undefined} className={cn(tab, view === t.key ? "text-primary" : "text-muted-foreground")}>
            <Icon name={t.icon} className="h-5 w-5" /> {t.name}
          </button>
        ))}
        <button onClick={() => setOpen(true)} className={cn(tab, "text-muted-foreground")}>
          <Icon name="Menu" className="h-5 w-5" /> More
        </button>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Move between Life OS views and life domains.</SheetDescription>
          </SheetHeader>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
