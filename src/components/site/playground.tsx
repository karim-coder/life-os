"use client";

import { useState, useSyncExternalStore } from "react";
import { addDays, differenceInCalendarDays, format, isSameDay, startOfDay } from "date-fns";
import { ArrowRight, Check, Plus } from "lucide-react";
import { DOMAINS, type DomainKey } from "@/lib/constants";
import { parseQuick } from "@/lib/quick-parse";
import { hue } from "@/lib/site-colors";
import { QuickPreview } from "@/components/life-os/quick-line";
import { LifeWheel } from "@/components/life-os/life-wheel";
import { cn } from "@/lib/utils";

interface Task { id: number; title: string; at: Date; domain: DomainKey; done: boolean }
interface Habit { title: string; domain: DomainKey; days: boolean[] }

const TAGS: Record<string, DomainKey> = {
  home: "admin", house: "admin", money: "wealth", work: "wealth", career: "wealth", bills: "wealth", run: "health", running: "health",
  gym: "health", family: "network", friends: "network", books: "growth", learn: "growth", study: "growth", fun: "creativity", travel: "creativity",
  journal: "mind_soul",
};
const START: [string, number, number, DomainKey, boolean?][] = [
  ["Long run, 12 km", 0, 7, "health", true],
  ["Book flights to Tokyo", 0, 17, "time_action"],
  ["Pay the rent", 1, 9, "wealth"],
  ["Coffee with Priya", 1, 16, "network"],
  ["Water the plants", 2, 19, "admin"],
  ["Finish Piranesi", 3, 21, "growth"],
  ["Glaze the blue bowls", 4, 11, "creativity"],
  ["Weekly review", 6, 18, "mind_soul"],
];
const HABITS: [string, DomainKey, string][] = [
  ["Meditate", "mind_soul", "11101111011110"],
  ["Run or walk", "health", "10110100111010"],
  ["Read", "growth", "11111011111110"],
];
const TRY = ["Call Sam friday at 3pm #friends", "Renew passport tomorrow 9am #home", "Try the new ramen place saturday #fun"];

function begin(today: Date): { tasks: Task[]; habits: Habit[] } {
  return {
    tasks: START.map(([title, day, hour, domain, done], id) => ({ id, title, domain, done: !!done, at: new Date(addDays(today, day).setHours(hour)) })),
    habits: HABITS.map(([title, domain, days]) => ({ title, domain, days: [...days].map((d) => d === "1") })),
  };
}

/** A small working copy of the app. Everything stays in this component's memory. */
export function Playground() {
  // The week depends on the visitor's clock, so it is drawn in the browser only.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  if (mounted) return <Board now={new Date()} />;
  // Until then a hidden week holds exactly the same space, whatever the screen width.
  return (
    <div className="relative" aria-hidden inert>
      <div className="invisible"><Board now={new Date(2026, 0, 5)} /></div>
      <div className="skeleton absolute inset-0 rounded-2xl" />
    </div>
  );
}

function Board({ now }: { now: Date }) {
  const [today] = useState(() => startOfDay(now));
  const [{ tasks, habits }, setState] = useState(() => begin(today));
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<DomainKey>("time_action");
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  const parsed = parseQuick(text);
  const fromTag = parsed.tagNames.map((t) => TAGS[t] ?? DOMAINS.find((d) => d.short.toLowerCase() === t.toLowerCase())?.key).find(Boolean);
  const domain = fromTag ?? picked;

  const edit = (id: number, change: (t: Task) => Task) => setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? change(t) : t)) }));
  const move = (id: number, day: Date) => edit(id, (t) => ({ ...t, at: addDays(t.at, differenceInCalendarDays(day, t.at)) }));

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const at = parsed.dueDate ?? new Date(new Date(today).setHours(18));
    setState((s) => ({ ...s, tasks: [...s.tasks, { id: Date.now(), title: parsed.title || text.trim(), at, domain, done: false }] }));
    setText("");
  }

  const later = tasks.filter((t) => differenceInCalendarDays(t.at, today) > 6);
  const counts = Object.fromEntries(DOMAINS.map((d) => [d.key, tasks.filter((t) => t.domain === d.key).length + habits.filter((h) => h.domain === d.key).length]));

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <form onSubmit={add} className="border-b border-border p-4 sm:p-5">
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Add a task"
            placeholder="Call Sam friday at 3pm #friends"
            autoComplete="off"
            className="h-12 min-w-0 flex-1 rounded-lg border border-input bg-background px-4 text-base outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30 sm:text-lg"
          />
          <button type="submit" disabled={!text.trim()} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-4 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            <Plus className="size-4" /> Add
          </button>
        </div>
        <div className="mt-3 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-2">
          {text ? <QuickPreview text={text} /> : (
            <>
              <span className="text-sm text-muted-foreground">Try one:</span>
              {TRY.map((t) => <button key={t} type="button" onClick={() => setText(t)} className="rounded text-left text-sm underline decoration-border underline-offset-4 hover:decoration-current">{t}</button>)}
            </>
          )}
          <div role="radiogroup" aria-label="Part of life" className="flex gap-1.5 sm:ml-auto">
            {DOMAINS.map((d) => (
              <button key={d.key} type="button" role="radio" aria-checked={domain === d.key} aria-label={d.name} title={d.name} onClick={() => setPicked(d.key)} style={hue(d.key)} className={cn("vivid size-6 rounded-md bg-[var(--vivid)]", domain === d.key && "ring-2 ring-foreground ring-offset-2 ring-offset-card")} />
            ))}
          </div>
        </div>
      </form>

      <ol className="grid gap-px bg-border lg:grid-cols-7">
        {week.map((day, i) => {
          const list = tasks.filter((t) => isSameDay(t.at, day)).sort((a, b) => +a.at - +b.at);
          return (
            <li
              key={i}
              onDragOver={(e) => { if (dragged !== null) { e.preventDefault(); setOver(i); } }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); if (dragged !== null) move(dragged, day); setOver(null); setDragged(null); }}
              className={cn("min-w-0 bg-card p-3 lg:min-h-60", !list.length && "hidden lg:block", over === i && "bg-accent")}
            >
              <p className="mb-2.5 flex items-baseline gap-2">
                <span className={cn("font-display text-lg font-semibold", i === 0 && "rounded bg-now-fill px-1.5 text-[oklch(0.2_0.03_80)]")}>{format(day, "d")}</span>
                <span className="text-sm text-muted-foreground">{i === 0 ? "Today" : format(day, "EEE")}</span>
              </p>
              <ul className="space-y-2">
                {list.map((t) => (
                  <li
                    key={t.id}
                    draggable
                    onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.title); setDragged(t.id); }}
                    onDragEnd={() => { setDragged(null); setOver(null); }}
                    style={hue(t.domain)}
                    className={cn("flood bright arrive group rounded-lg p-2.5 text-sm lg:cursor-grab", t.done && "opacity-75", dragged === t.id && "opacity-40")}
                  >
                    <div className="flex items-start gap-2">
                      <button type="button" role="checkbox" aria-checked={t.done} aria-label={`${t.title}, done`} onClick={() => edit(t.id, (x) => ({ ...x, done: !x.done }))} className={cn("mt-px grid size-[18px] shrink-0 place-items-center rounded border-2 border-[var(--ink)]", t.done && "bg-[var(--ink)] text-[var(--field)]")}>
                        {t.done && <Check className="size-3" strokeWidth={4} />}
                      </button>
                      <span className={cn("min-w-0 flex-1 hyphens-auto break-words font-medium leading-snug", t.done && "line-through")}>{t.title}</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between pl-[26px] text-xs">
                      {format(t.at, "HH:mm")}
                      <button type="button" onClick={() => move(t.id, addDays(day, 1))} aria-label={`Move ${t.title} to the next day`} title="Next day" className="-m-1 rounded p-1 hover:bg-[color-mix(in_oklab,var(--ink)_14%,transparent)]"><ArrowRight className="size-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {later.length > 0 && <p className="border-t border-border px-5 py-3 text-sm"><span className="text-muted-foreground">Later: </span>{later.map((t) => `${t.title}, ${format(t.at, "d MMMM")}`).join("; ")}</p>}

      <div className="grid gap-8 border-t border-border p-5 md:grid-cols-[1fr_17rem] md:gap-12">
        <div>
          <h3 className="font-display text-lg font-semibold">Habits</h3>
          <ul className="mt-4 space-y-5">
            {habits.map((h, n) => {
              const days = [...h.days].reverse();
              const from = days[0] ? 0 : 1; // today still counts as open
              const end = days.indexOf(false, from);
              const streak = (end < 0 ? days.length : end) - from;
              return (
                <li key={h.title} style={hue(h.domain)} className="vivid">
                  <p className="mb-2 flex justify-between text-sm"><span className="font-medium">{h.title}</span><span className="text-muted-foreground">{streak} {streak === 1 ? "day" : "days"} in a row</span></p>
                  <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1 sm:gap-1.5">
                    {h.days.map((on, i) => (
                      <button
                        key={i}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        aria-label={`${h.title}, ${format(addDays(today, i - 13), "d MMMM")}`}
                        onClick={() => setState((s) => ({ ...s, habits: s.habits.map((x, k) => (k === n ? { ...x, days: x.days.map((v, j) => (j === i ? !v : v)) } : x)) }))}
                        className={cn("aspect-square rounded-[5px] transition-colors", on ? "bg-[var(--vivid)]" : "bg-muted hover:bg-border", i === 13 && "outline-2 outline-offset-1 outline-now-fill")}
                      />
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <LifeWheel vivid counts={counts} onSelect={setPicked} />
      </div>
      <p className="flex flex-wrap justify-between gap-2 border-t border-border px-5 py-3 text-sm text-muted-foreground">
        This lives in your browser tab. Nothing is saved or sent.
        <button type="button" onClick={() => setState(begin(today))} className="underline underline-offset-4 hover:text-foreground">Start over</button>
      </p>
    </div>
  );
}
