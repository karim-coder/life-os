"use client";

import { useEffect, useState } from "react";
import { chime, finishFocus, loadFocus, secondsLeft, useFocus } from "@/store/focus";
import { useLifeOS } from "@/store/life-os";
import { useToggleHabit } from "@/lib/hooks";
import { dayKey } from "@/lib/dates";
import { notify } from "@/lib/toast";
import { sendNotification } from "./notifications";
import { Icon } from "./icon";

export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** Re-renders every second while a session runs. */
export function useSecondsLeft() {
  const state = useFocus();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!state.endsAt) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [state.endsAt]);
  return secondsLeft(state);
}

/** Watches the timer from any view and shows it in the top bar. */
export function FocusRunner() {
  const { endsAt, mode } = useFocus();
  const setView = useLifeOS((s) => s.setView);
  const view = useLifeOS((s) => s.view);
  const { mutate: logHabit } = useToggleHabit();
  const left = useSecondsLeft();

  useEffect(loadFocus, []);
  useEffect(() => {
    if (!endsAt) return;
    const check = () => {
      const end = finishFocus();
      if (!end) return;
      if (useFocus.getState().sound) chime();
      if (!end.worked) {
        notify.success("Break's over");
        return sendNotification("Break's over", "Ready for another round?");
      }
      if (end.target?.type === "habit") {
        logHabit({ id: end.target.id, date: dayKey(end.endedAt), done: true }, {
          onError: () => notify.error(`Could not tick off ${end.target!.title}`),
        });
      }
      const title = `${end.minutes} minutes of focus`;
      const detail = end.target?.type === "habit" ? `${end.target.title} is ticked off for today.` : "Time for a break.";
      notify.success(title, detail);
      sendNotification(title, detail);
    };
    check();
    const t = setInterval(check, 500);
    return () => clearInterval(t);
  }, [endsAt, logHabit]);

  if (!endsAt || view === "focus") return null;
  return (
    <button onClick={() => setView("focus")} className="flex h-9 items-center gap-1.5 rounded-md bg-accent px-2.5 text-sm font-medium tabular-nums" aria-label={`${mode === "focus" ? "Focus" : "Break"} timer running. Open it`}>
      <Icon name={mode === "focus" ? "Timer" : "Coffee"} className="text-now" /> {clock(left)}
    </button>
  );
}
