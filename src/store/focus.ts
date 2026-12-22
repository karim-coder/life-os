"use client";

import { create } from "zustand";
import { dayKey } from "@/lib/dates";

export type FocusMode = "focus" | "short" | "long";
export interface FocusTarget { id: string; type: "task" | "habit"; title: string }

interface FocusState {
  mode: FocusMode;
  minutes: Record<FocusMode, number>;
  /** Clock time the running session ends, or null while paused. */
  endsAt: number | null;
  /** Seconds left while paused. */
  left: number;
  target: FocusTarget | null;
  sound: boolean;
  day: string;
  sessions: number;
  focused: number;
}

const KEY = "lifeos-focus";
const initial: FocusState = {
  mode: "focus", minutes: { focus: 25, short: 5, long: 15 }, endsAt: null, left: 25 * 60,
  target: null, sound: true, day: "", sessions: 0, focused: 0,
};

// The end time is stored, not a countdown, so the timer survives a refresh,
// a sleeping tab and moving to another view.
export const useFocus = create<FocusState>(() => initial);
const { getState: get, setState: set } = useFocus;

export function loadFocus() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved) set({ ...initial, ...saved });
  } catch {
    // unreadable state starts fresh
  }
  if (get().day !== dayKey()) set({ day: dayKey(), sessions: 0, focused: 0 });
}
useFocus.subscribe((s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // private windows may refuse storage; the timer still runs
  }
});

export const secondsLeft = (s: FocusState) => (s.endsAt ? Math.max(0, Math.ceil((s.endsAt - Date.now()) / 1000)) : s.left);
export const startFocus = () => set((s) => ({ endsAt: Date.now() + (s.left || s.minutes[s.mode] * 60) * 1000 }));
export const pauseFocus = () => set((s) => ({ left: secondsLeft(s), endsAt: null }));
export const setMode = (mode: FocusMode) => set((s) => ({ mode, endsAt: null, left: s.minutes[mode] * 60 }));
export const setMinutes = (n: number) =>
  set((s) => {
    const m = Math.min(180, Math.max(1, Math.round(n) || 1));
    return { minutes: { ...s.minutes, [s.mode]: m }, endsAt: null, left: m * 60 };
  });

/** Ends a session whose time is up. Returns what finished, or null if nothing did. */
export function finishFocus() {
  const s = get();
  if (!s.endsAt || Date.now() < s.endsAt) return null;
  const today = dayKey();
  const fresh = s.day !== today;
  const worked = s.mode === "focus";
  const sessions = (fresh ? 0 : s.sessions) + (worked ? 1 : 0);
  const minutes = s.minutes[s.mode];
  const next: FocusMode = worked ? (sessions % 4 === 0 ? "long" : "short") : "focus";
  set({
    day: today, sessions, focused: (fresh ? 0 : s.focused) + (worked ? minutes : 0),
    mode: next, endsAt: null, left: s.minutes[next] * 60,
  });
  return { worked, minutes, target: s.target, next, endedAt: s.endsAt };
}

export function chime() {
  try {
    const ctx = new AudioContext();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain).connect(ctx.destination);
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.15;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  } catch {
    // no audio available
  }
}
