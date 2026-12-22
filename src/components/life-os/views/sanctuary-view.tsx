"use client";

import { useEffect, useState } from "react";
import { useItems } from "@/lib/hooks";
import { fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "../icon";
import { PageHeader, SectionCard } from "../layout";
import { RowBones } from "../skeletons";

/** Seconds to breathe in, hold, breathe out, and rest. */
const PATTERNS = [
  { name: "Calm", steps: [4, 4, 6, 2] },
  { name: "Box", steps: [4, 4, 4, 4] },
  { name: "Wind down", steps: [4, 7, 8, 0] },
];
const WORDS = ["Breathe in", "Hold", "Breathe out", "Rest"];

function Breathing() {
  const [pattern, setPattern] = useState(PATTERNS[0]);
  const [step, setStep] = useState<number | null>(null);
  const [rounds, setRounds] = useState(0);
  const running = step !== null;

  useEffect(() => {
    if (step === null) return;
    const timer = setTimeout(() => {
      let next = (step + 1) % 4;
      if (!pattern.steps[next]) next = (next + 1) % 4;
      if (next === 0) setRounds((r) => r + 1);
      setStep(next);
    }, pattern.steps[step] * 1000);
    return () => clearTimeout(timer);
  }, [step, pattern]);

  const large = step === 0 || step === 1;
  return (
    <SectionCard className="flex flex-col items-center text-center">
      <div className="flex justify-center gap-1 rounded-md bg-muted p-1">
        {PATTERNS.map((p) => (
          <button key={p.name} disabled={running} aria-pressed={p === pattern} onClick={() => setPattern(p)} className={cn("rounded px-3 py-1 text-sm disabled:opacity-60", p === pattern ? "bg-card font-medium" : "text-muted-foreground")}>{p.name}</button>
        ))}
      </div>
      <div className="mx-auto my-6 flex size-60 items-center justify-center rounded-full border border-border">
        <div
          className="flex size-56 items-center justify-center rounded-full bg-mind/20 motion-reduce:!transform-none"
          style={{ transform: `scale(${!running ? 0.62 : large ? 1 : 0.5})`, transition: `transform ${running ? pattern.steps[step] : 0.4}s ease-in-out` }}
        />
        <p className="absolute font-display text-xl font-medium" aria-live="polite">{running ? WORDS[step] : pattern.steps.filter(Boolean).join("-")}</p>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">{running ? (rounds ? `${rounds} ${rounds === 1 ? "round" : "rounds"} done` : "Follow the circle") : `In ${pattern.steps[0]}, hold ${pattern.steps[1]}, out ${pattern.steps[2]}${pattern.steps[3] ? `, rest ${pattern.steps[3]}` : ""} seconds`}</p>
      <Button variant={running ? "outline" : "default"} onClick={() => { setRounds(0); setStep(running ? null : 0); }}>{running ? "Stop" : "Start breathing"}</Button>
    </SectionCard>
  );
}

export function SanctuaryView() {
  const { openItemDetail, openItemEditor, openJournalEditor } = useLifeOS();
  const { data, isLoading } = useItems({ type: "affirmation,vision,journal", status: "active,done" });
  const of = (type: string) => (data?.items ?? []).filter((i: any) => i.type === type);
  const words = of("affirmation");
  const visions = of("vision");
  const when = (j: any) => j.scheduledAt || j.createdAt;
  const journal = of("journal").sort((a: any, b: any) => +new Date(when(b)) - +new Date(when(a))).slice(0, 4);
  const now = new Date();
  // One a day, in turn, counted from a fixed date in the user's own time zone.
  const today = words.length ? words[Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000) % words.length] : null;
  const add = (type: string, label: string) => <Button size="sm" variant="ghost" onClick={() => openItemEditor({ type })}><Icon name="Plus" /> {label}</Button>;

  return (
    <div className="space-y-6">
      <PageHeader title="Sanctuary" subtitle="Slow down for a minute." actions={<Button onClick={() => openJournalEditor(null)}><Icon name="PenLine" /> Write in your journal</Button>} />
      {isLoading ? <div className="skeleton h-[250px] rounded-lg" /> : (
        <section className="rounded-lg bg-accent px-6 py-10 text-center sm:py-14">
          {today ? (
            <>
              <blockquote className="mx-auto max-w-2xl font-display text-2xl font-medium text-balance sm:text-4xl">{today.title}</blockquote>
              {today.content && <p className="mx-auto mt-3 max-w-prose text-muted-foreground">{today.content}</p>}
              <div className="mt-5">{add("affirmation", "Add another")}</div>
            </>
          ) : (
            <>
              <p className="font-display text-2xl font-medium">What do you want to remember?</p>
              <p className="mt-2 text-muted-foreground">Write a line to yourself and it appears here. With several, you get one a day.</p>
              <Button className="mt-5" variant="outline" onClick={() => openItemEditor({ type: "affirmation" })}>Write an affirmation</Button>
            </>
          )}
        </section>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2 lg:[&>*]:min-w-0">
        <Breathing />
        <div className="space-y-6">
          <SectionCard title="Visions" action={add("vision", "Add")}>
            {isLoading ? <RowBones rows={2} tall /> : visions.length ? (
              <ul className="divide-y divide-border">
                {visions.map((v: any) => (
                  <li key={v.id}>
                    <button onClick={() => openItemDetail(v.id)} className="block w-full py-2.5 text-left">
                      <span className="block text-sm font-medium">{v.title}</span>
                      {v.content && <span className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{v.content}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Describe a day in the life you are working towards.</p>}
          </SectionCard>
          <SectionCard title="Journal">
            {isLoading ? <RowBones rows={4} tall /> : journal.length ? (
              <ul className="divide-y divide-border">
                {journal.map((j: any) => (
                  <li key={j.id}>
                    <button onClick={() => openJournalEditor(j.id)} className="block w-full py-2.5 text-left">
                      <span className="flex justify-between gap-3 text-sm"><span className="truncate font-medium">{j.title}</span><span className="shrink-0 text-muted-foreground">{fmtDate(when(j))}</span></span>
                      {j.content && <span className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{j.content.replace(/[#*_>`]/g, "")}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Your entries appear here.</p>}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
