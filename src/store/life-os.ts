"use client";

import { create } from "zustand";

import type { Place, ViewKey } from "@/lib/routes";

export type { ViewKey };

interface LifeOSState {
  /** False until the address bar has been read. */
  ready: boolean;
  view: ViewKey;
  selectedProjectId: string | null;
  quickCaptureOpen: boolean;
  itemDetailId: string | null;
  itemEditorOpen: boolean;
  itemEditorSeed: Record<string, any> | null;
  commandOpen: boolean;
  calendarLayers: string[];
  calendarLayerMode: "type" | "domain";
  journalEditId: string | null;

  setView: (v: ViewKey) => void;
  goTo: (place: Place) => void;
  openProject: (id: string) => void;
  setQuickCaptureOpen: (v: boolean) => void;
  openItemDetail: (id: string) => void;
  closeItemDetail: () => void;
  openItemEditor: (seed?: any) => void;
  closeItemEditor: () => void;
  setCommandOpen: (v: boolean) => void;
  toggleLayer: (id: string) => void;
  setCalendarLayerMode: (m: "type" | "domain") => void;
  openJournalEditor: (id: string | null) => void;
}

export const useLifeOS = create<LifeOSState>((set) => ({
  ready: false,
  view: "dashboard",
  selectedProjectId: null,
  quickCaptureOpen: false,
  itemDetailId: null,
  itemEditorOpen: false,
  itemEditorSeed: null,
  commandOpen: false,
  calendarLayers: [],
  calendarLayerMode: "domain",
  journalEditId: null,

  setView: (v) => set({ view: v, selectedProjectId: null, journalEditId: null, itemDetailId: null }),
  goTo: (place) => set({ ...place, ready: true }),
  openProject: (id) => set({ view: "projects", selectedProjectId: id, itemDetailId: null }),
  setQuickCaptureOpen: (v) => set({ quickCaptureOpen: v }),
  openItemDetail: (id) => set({ itemDetailId: id }),
  closeItemDetail: () => set({ itemDetailId: null }),
  openItemEditor: (seed = null) => set({ itemEditorOpen: true, itemEditorSeed: seed }),
  closeItemEditor: () => set({ itemEditorOpen: false, itemEditorSeed: null }),
  setCommandOpen: (v) => set({ commandOpen: v }),
  toggleLayer: (id) =>
    set((s) => ({
      calendarLayers: s.calendarLayers.includes(id)
        ? s.calendarLayers.filter((l) => l !== id)
        : [...s.calendarLayers, id],
    })),
  setCalendarLayerMode: (m) => set({ calendarLayerMode: m, calendarLayers: [] }),
  openJournalEditor: (id) => set({ view: "journal", journalEditId: id, itemDetailId: null }),
}));
