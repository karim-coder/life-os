"use client";

import { format, parseISO } from "date-fns";
import { useHabits, useToggleHabit, type Habit } from "@/lib/hooks";
import { shiftDay } from "@/lib/days";
import { DOMAIN_MAP } from "@/lib/constants";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "../layout";
import { SkeletonBody } from "../skeletons";
import { Icon } from "../icon";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const label = (day: string) => format(parseISO(day), "EEEE d MMMM");

export function useTick() {
  const toggle = useToggleHabit();
  return (id: string, date: string, done: boolean) =>
    toggle.mutate({ id, date, done }, { onError: (e) => notify.error(e.message) });
}

export function HabitsView() {
  const { data, isLoading } = useHabits();
  const openItemEditor = useLifeOS((s) => s.openItemEditor);
  const add = () => openItemEditor({ type: "habit", metadata: { cadence: "daily", target: 1 } });
  const doneToday = data?.habits.filter((h) => h.days.includes(data.today)).length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habits"
        subtitle={data?.habits.length ? `${doneToday} of ${plural(data.habits.length, "habit")} done today.` : isLoading ? "\u00a0" : undefined}
        actions={<Button size="sm" onClick={add}><Icon name="Plus" /> New habit</Button>}
      />
      {isLoading ? (
        <SkeletonBody view="habits" />
      ) : !data?.habits.length ? (
        <EmptyState icon="Repeat" title="No habits yet" description="Start with one small thing you can do most days." action={{ label: "Add a habit", onClick: add }} />
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {data.habits.map((h) => <HabitRow key={h.id} habit={h} today={data.today} />)}
        </div>
      )}
    </div>
  );
}

function HabitRow({ habit, today }: { habit: Habit & { domain?: { key: string } }; today: string }) {
  const tick = useTick();
  const openItemDetail = useLifeOS((s) => s.openItemDetail);
  const color = DOMAIN_MAP[habit.domain?.key ?? ""]?.color ?? "var(--primary)";
  const unit = habit.metadata?.cadence === "weekly" ? "week" : "day";
  const done = new Set(habit.days);
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
  const last30 = Array.from({ length: 30 }, (_, i) => shiftDay(today, -i)).filter((d) => done.has(d)).length;

  return (
    <section className="p-4 sm:p-5" aria-label={habit.title}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">
            <button onClick={() => openItemDetail(habit.id)} className="text-left hover:underline">{habit.title}</button>
          </h2>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{plural(habit.streak, unit)}</span> in a row, best {habit.best}. {last30} of the last 30 days.
          </p>
        </div>
        <div className="flex gap-1" role="group" aria-label="Last seven days">
          {week.map((day) => {
            const on = done.has(day);
            return (
              <button
                key={day}
                role="checkbox"
                aria-checked={on}
                aria-label={label(day)}
                onClick={() => tick(habit.id, day, !on)}
                className="group flex w-10 flex-col items-center gap-1 text-xs text-muted-foreground"
              >
                <span className={cn(day === today && "font-semibold text-now")}>{format(parseISO(day), "EEEEEE")}</span>
                <span
                  className={cn("flex size-8 items-center justify-center rounded-md border-[1.5px] text-white", !on && "border-input bg-background group-hover:border-foreground", day === today && !on && "border-now")}
                  style={on ? { background: color, borderColor: color } : undefined}
                >
                  {on && <Icon name="Check" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <YearGrid done={done} today={today} color={color} />
    </section>
  );
}

/** A year of days in weekly columns, newest on the right. Narrow screens show the most recent part. */
export function YearGrid({ done, today, color, weeks = 53 }: { done: Set<string>; today: string; color: string; weeks?: number }) {
  const weekday = (parseISO(today).getDay() + 6) % 7;
  const start = shiftDay(today, -weekday - (weeks - 1) * 7);
  const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => shiftDay(start, w * 7 + d)));
  const total = [...done].filter((d) => d >= start).length;
  return (
    <div className="mt-4 flex justify-end overflow-hidden" role="img" aria-label={`${plural(total, "day")} done since ${label(start)}`}>
      {columns.map((days, i) => {
        const month = format(parseISO(days[0]), "MMM");
        const isNew = i > 0 && i < weeks - 1 && month !== format(parseISO(columns[i - 1][0]), "MMM");
        return (
          <div key={days[0]} className="relative w-3 shrink-0 pt-4 xl:w-auto xl:flex-1">
            {isNew && <span className="absolute left-0 top-0 text-[11px] leading-none text-muted-foreground">{month}</span>}
            {days.map((day) => (
              <div key={day} className="pb-0.5 pr-0.5" title={day <= today ? `${label(day)}: ${done.has(day) ? "done" : "not done"}` : undefined}>
                <div
                  className={cn("aspect-square w-full rounded-[2px]", day > today && "invisible", day === today && !done.has(day) && "ring-1 ring-inset ring-now")}
                  style={{ background: done.has(day) ? color : "var(--muted)" }}
                />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
