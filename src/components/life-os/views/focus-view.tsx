"use client";

import { useItems } from "@/lib/hooks";
import { chime, pauseFocus, setMinutes, setMode, startFocus, useFocus, type FocusMode } from "@/store/focus";
import { useLifeOS } from "@/store/life-os";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, SectionCard } from "../layout";
import { Icon } from "../icon";
import { clock, useSecondsLeft } from "../focus-runner";

const MODES: Record<FocusMode, string> = { focus: "Focus", short: "Short break", long: "Long break" };
const TICKS = 60;

export function FocusView() {
  const { mode, minutes, endsAt, target, sound, sessions, focused } = useFocus();
  const left = useSecondsLeft();
  const openItemEditor = useLifeOS((s) => s.openItemEditor);
  const { data: tasks } = useItems({ type: "task", status: "active" });
  const { data: habits } = useItems({ type: "habit", status: "active" });
  const total = minutes[mode] * 60;
  const elapsed = Math.round(((total - left) / total) * TICKS);
  const color = mode === "focus" ? "var(--now-fill)" : "var(--primary)";
  const started = left < total;

  function pick(value: string) {
    const [type, id] = value.split(":");
    const item = (type === "habit" ? habits : tasks)?.items.find((i) => i.id === id);
    useFocus.setState({ target: item ? { id, type: type as "task" | "habit", title: item.title } : null });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Focus timer"
        subtitle="Keeps running while you use the rest of the app."
        actions={
          <Button variant="outline" size="sm" aria-pressed={sound} onClick={() => { useFocus.setState({ sound: !sound }); if (!sound) chime(); }}>
            <Icon name={sound ? "Volume2" : "VolumeX"} /> {sound ? "Sound on" : "Sound off"}
          </Button>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SectionCard>
          <div className="mx-auto flex w-fit gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Session type">
            {(Object.keys(MODES) as FocusMode[]).map((m) => (
              <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={cn("rounded-md px-3 py-1.5 text-sm", mode === m ? "bg-card font-medium" : "text-muted-foreground hover:text-foreground")}>{MODES[m]}</button>
            ))}
          </div>

          <div className="relative mx-auto my-8 aspect-square w-full max-w-80">
            <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true">
              {Array.from({ length: TICKS }, (_, i) => (
                <line key={i} x1="100" y1="6" x2="100" y2={i % 5 ? 16 : 20} strokeWidth="3" strokeLinecap="round" transform={`rotate(${(i * 360) / TICKS} 100 100)`} stroke={i < elapsed ? color : "var(--muted)"} />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div role="timer" className="font-display text-6xl font-semibold tabular-nums sm:text-7xl">{clock(left)}</div>
              <p className="mt-1 max-w-48 truncate text-sm text-muted-foreground">{target && mode === "focus" ? target.title : endsAt ? "Running" : started ? "Paused" : "Ready"}</p>
            </div>
          </div>

          <div className="flex justify-center gap-2">
            <Button size="lg" className="min-w-32" onClick={endsAt ? pauseFocus : startFocus}>
              <Icon name={endsAt ? "Pause" : "Play"} /> {endsAt ? "Pause" : started ? "Resume" : "Start"}
            </Button>
            {started && <Button size="lg" variant="outline" onClick={() => setMode(mode)}><Icon name="RotateCcw" /> Reset</Button>}
          </div>
          <label className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            Length
            <input type="number" min={1} max={180} value={minutes[mode]} disabled={!!endsAt} onChange={(e) => setMinutes(Number(e.target.value))} className="h-8 w-16 rounded-md border border-input bg-background px-2 text-center text-foreground tabular-nums disabled:opacity-60" />
            minutes
          </label>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard title="Working on">
            <Select value={target ? `${target.type}:${target.id}` : "none"} onValueChange={pick}>
              <SelectTrigger className="w-full" aria-label="Working on"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="none">Nothing in particular</SelectItem>
                {!!habits?.items.length && <SelectGroup><SelectLabel>Habits</SelectLabel>{habits.items.map((h) => <SelectItem key={h.id} value={`habit:${h.id}`}>{h.title}</SelectItem>)}</SelectGroup>}
                {!!tasks?.items.length && <SelectGroup><SelectLabel>Tasks</SelectLabel>{tasks.items.map((t) => <SelectItem key={t.id} value={`task:${t.id}`}>{t.title}</SelectItem>)}</SelectGroup>}
              </SelectContent>
            </Select>
            <p className="mt-2 text-sm text-muted-foreground">{target?.type === "habit" ? "It's ticked off for today when the session ends." : "Pick a habit and it's ticked off when the session ends."}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => openItemEditor({ type: "task" })}><Icon name="Plus" /> New task</Button>
          </SectionCard>
          <SectionCard title="Today">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted-foreground">Sessions</dt><dd className="font-display text-3xl font-semibold tabular-nums">{sessions}</dd></div>
              <div><dt className="text-muted-foreground">Minutes</dt><dd className="font-display text-3xl font-semibold tabular-nums">{focused}</dd></div>
            </dl>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
