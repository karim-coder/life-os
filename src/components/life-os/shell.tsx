"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { useLifeOS, type ViewKey } from "@/store/life-os";
import { NAV, fromPath, toPath, viewName, type Place } from "@/lib/routes";
import { api } from "@/lib/hooks";
import { isShortcut } from "@/lib/shortcut";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { QuickCapture } from "./quick-capture";
import { ItemEditor } from "./item-editor";
import { ItemDetailSheet } from "./item-detail-sheet";
import { CommandPalette } from "./command-palette";
import { ShortcutsHelp } from "./shortcuts-help";
import { NotificationManager } from "./notifications";
import { OnboardingFlow } from "./onboarding-flow";
import { ViewSkeleton } from "./skeletons";
import { DashboardView } from "./views/dashboard-view";

// Each view is its own download, so opening the app stays quick.
function loading() {
  return <Loading />;
}
function Loading() {
  const view = useLifeOS((s) => s.view);
  const selectedProjectId = useLifeOS((s) => s.selectedProjectId);
  return <ViewSkeleton view={view} selectedProjectId={selectedProjectId} />;
}
const VIEWS: Partial<Record<ViewKey, React.ComponentType>> = {
  dashboard: DashboardView,
  inbox: dynamic(() => import("./views/inbox-view").then((m) => m.InboxView), { loading }),
  tasks: dynamic(() => import("./views/tasks-view").then((m) => m.TasksView), { loading }),
  calendar: dynamic(() => import("./views/calendar-view").then((m) => m.CalendarView), { loading }),
  agenda: dynamic(() => import("./views/agenda-view").then((m) => m.AgendaView), { loading }),
  habits: dynamic(() => import("./views/habits-view").then((m) => m.HabitsView), { loading }),
  focus: dynamic(() => import("./views/focus-view").then((m) => m.FocusView), { loading }),
  projects: dynamic(() => import("./views/projects-view").then((m) => m.ProjectsView), { loading }),
  graph: dynamic(() => import("./views/graph-view").then((m) => m.GraphView), { loading }),
  sanctuary: dynamic(() => import("./views/sanctuary-view").then((m) => m.SanctuaryView), { loading }),
  journal: dynamic(() => import("./views/journal-editor-view").then((m) => m.JournalEditorView), { loading }),
  reviews: dynamic(() => import("./views/reviews-view").then((m) => m.ReviewsView), { loading }),
  insights: dynamic(() => import("./views/insights-view").then((m) => m.InsightsView), { loading }),
  all: dynamic(() => import("./views/all-items-view").then((m) => m.AllItemsView), { loading }),
  settings: dynamic(() => import("./views/settings-view").then((m) => m.SettingsView), { loading }),
};
const DomainView = dynamic(() => import("./views/domain-view").then((m) => m.DomainView), { loading });

/** Keeps the address bar and the store in step, in both directions. */
function useAddress() {
  useEffect(() => {
    const read = () => useLifeOS.getState().goTo(fromPath(window.location.pathname, window.location.search));
    read();
    const stop = useLifeOS.subscribe((state) => {
      const path = toPath(state);
      if (path === window.location.pathname + window.location.search) return;
      const samePage = path.split("?")[0] === window.location.pathname;
      window.history[samePage ? "replaceState" : "pushState"](null, "", path);
    });
    window.addEventListener("popstate", read);
    return () => {
      stop();
      window.removeEventListener("popstate", read);
    };
  }, []);
}

/** `place` is the page in the address, so the server can already draw its outline. */
export function Shell({ place }: { place: Place }) {
  useAddress();
  const ready = useLifeOS((s) => s.ready);
  const view = useLifeOS((s) => s.view);
  const setView = useLifeOS((s) => s.setView);
  const main = useRef<HTMLElement>(null);
  const qc = useQueryClient();

  useEffect(() => {
    let waiting = 0; // time until which "g" is waiting for its second key
    function handler(e: KeyboardEvent) {
      if (!isShortcut(e)) return;
      const key = e.key.toLowerCase();
      if (Date.now() < waiting) {
        waiting = 0;
        const target = NAV.find((n) => n.hotkey === key);
        if (target) {
          e.preventDefault();
          setView(target.key);
        }
      } else if (key === "g") {
        waiting = Date.now() + 1000;
      } else if (key === "/") {
        e.preventDefault();
        document.getElementById("search")?.focus();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setView]);

  // Moves recurring bills on and wakes snoozed items.
  useEffect(() => {
    api("/api/scheduler", "POST")
      .then(({ summary }) => (summary.financeUpdated || summary.woken) && qc.invalidateQueries())
      .catch(() => {});
  }, [qc]);

  useEffect(() => {
    if (!ready) return;
    main.current?.scrollTo(0, 0);
    document.title = `${viewName(view)} | Life OS`;
  }, [view, ready]);

  const View = VIEWS[view];
  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <a href="#main" className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main" ref={main} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none">
          <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pt-8">
            {!ready ? <ViewSkeleton {...place} /> : View ? <View /> : <DomainView key={view} domainKey={view} />}
          </div>
        </main>
      </div>
      <QuickCapture />
      <ItemEditor />
      <ItemDetailSheet />
      <CommandPalette />
      <ShortcutsHelp />
      <NotificationManager />
      <OnboardingFlow />
    </div>
  );
}
