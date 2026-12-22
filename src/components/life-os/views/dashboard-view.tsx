"use client";

import { format } from "date-fns";
import { useLifeOS } from "@/store/life-os";
import { useStats, useItems, useProjects, useReviews } from "@/lib/hooks";
import { daysFromToday, fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Icon } from "../icon";
import { SectionCard, EmptyState } from "../layout";
import { PanelBones, TaskBones } from "../skeletons";
import { CheckButton } from "../item-card";
import { QuickLine } from "../quick-line";
import { LifeWheel } from "../life-wheel";
import { MoodCheckIn } from "../mood-check-in";
import { FollowUps, OnThisDay, Reading } from "../panels";
import { useTick } from "./habits-view";

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function DashboardView() {
  const { setView, openProject } = useLifeOS();
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: taskData, isLoading } = useItems({ type: "task", status: "active" });
  const { data: projectData, isLoading: projectsLoading } = useProjects();
  const { data: reviewData } = useReviews();

  const now = new Date();
  const tasks = (taskData?.items ?? [])
    .filter((t) => t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.priority - a.priority);
  const overdue = tasks.filter((t) => daysFromToday(t.dueDate) < 0);
  const today = tasks.filter((t) => daysFromToday(t.dueDate) === 0);
  const next = tasks.filter((t) => daysFromToday(t.dueDate) > 0).slice(0, 4);
  const projects = (projectData?.projects ?? []).filter((p) => p.status === "active").slice(0, 4);
  const lastReview = reviewData?.reviews.find((r) => r.wins || r.learnings || r.gratitude || r.challenges);
  const since = lastReview ? -daysFromToday(lastReview.date) : null;
  const counts = Object.fromEntries((stats?.byDomain ?? []).filter((d: any) => d.domain).map((d: any) => [d.domain, d.count]));

  const summary = [
    today.length ? `${count(today.length, "task")} due` : "Nothing due",
    overdue.length ? `${overdue.length} overdue` : "",
    stats?.completedToday ? `${stats.completedToday} done` : "",
    stats?.inboxCount ? `${stats.inboxCount} in the inbox` : "",
  ].filter(Boolean).join(", ");

  return (
    <div className="space-y-6 lg:space-y-8">
      <header>
        <h1 className="text-4xl font-semibold sm:text-5xl">{format(now, "EEEE, d MMMM")}</h1>
        <p className="mt-2 text-muted-foreground">{isLoading ? "\u00a0" : `${summary}.`}</p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <SectionCard title="Tasks" action={<LinkButton onClick={() => setView("tasks")}>Plan the week</LinkButton>}>
            <QuickLine defaults={{ dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9).toISOString() }} placeholder="Add to today, or say when: “Call Sam friday 3pm”" />
            <div className="mt-4 space-y-5">
              {isLoading ? (
                <TaskBones />
              ) : tasks.length ? (
                <>
                  <TaskGroup title="Overdue" tasks={overdue.slice(0, 6)} tone="text-destructive" />
                  <TaskGroup title="Today" tasks={today} tone="text-now" />
                  <TaskGroup title="Coming up" tasks={next} />
                </>
              ) : (
                <EmptyState icon="Coffee" title="Nothing scheduled" description="Type above to plan something, or enjoy the open day." />
              )}
            </div>
          </SectionCard>

          {statsLoading ? <PanelBones rows={5} tall={false} /> : <HabitsToday habits={stats?.habitStats ?? []} today={stats?.today} />}

          {projectsLoading && <PanelBones rows={3} />}
          {projects.length > 0 && (
            <SectionCard title="Projects" action={<LinkButton onClick={() => setView("projects")}>All projects</LinkButton>}>
              <ul className="-my-2 divide-y divide-border">
                {projects.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => openProject(p.id)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3 text-left sm:grid-cols-[minmax(0,1fr)_10rem_3rem]">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{p.name}</span>
                        {p.description && <span className="block truncate text-sm text-muted-foreground">{p.description}</span>}
                      </span>
                      <span className="hidden h-1.5 overflow-hidden rounded-full bg-muted sm:block">
                        <span className="block h-full rounded-full" style={{ width: `${p.progress}%`, background: p.color }} />
                      </span>
                      <span className="text-right text-sm tabular-nums text-muted-foreground">{p.progress}%</span>
                    </button>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
        </div>

        <div className="space-y-6">
          <SectionCard title="Your life right now">
            <LifeWheel counts={counts} onSelect={setView} />
          </SectionCard>
          <MoodCheckIn />
          {reviewData && (since === null || since > 1) && (
            <SectionCard title="Reflection">
              <p className="text-sm text-muted-foreground">
                {since === null ? "Five short questions to close the day." : `Your last reflection was ${count(since, "day")} ago.`}
              </p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => setView("reviews")}>Reflect on today</Button>
            </SectionCard>
          )}
          {(stats?.week.income > 0 || stats?.week.expense > 0) && (
            <SectionCard title="Money this week" action={<LinkButton onClick={() => setView("wealth")}>Details</LinkButton>}>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-muted-foreground">In</dt><dd className="font-display text-xl font-semibold tabular-nums">${stats.week.income.toLocaleString()}</dd></div>
                <div><dt className="text-muted-foreground">Out</dt><dd className="font-display text-xl font-semibold tabular-nums">${stats.week.expense.toLocaleString()}</dd></div>
              </dl>
            </SectionCard>
          )}
          <FollowUps />
          <OnThisDay />
          <Reading />
        </div>
      </div>
    </div>
  );
}

function LinkButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className="text-sm font-medium text-primary hover:underline">{children}</button>;
}

function TaskGroup({ title, tasks, tone }: { title: string; tasks: any[]; tone?: string }) {
  const openItemDetail = useLifeOS((s) => s.openItemDetail);
  if (!tasks.length) return null;
  return (
    <div>
      <h3 className={cn("text-sm font-medium", tone ?? "text-muted-foreground")}>{title}</h3>
      <ul className="divide-y divide-border">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center gap-3 py-2.5">
            <CheckButton item={t} />
            <button onClick={() => openItemDetail(t.id)} className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 text-left">
              <span className="text-sm">{t.title}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {t.priority >= 3 && <Icon name="Flag" className="h-3 w-3 text-destructive" aria-label="High priority" />}
                {t.project?.name}
                {title !== "Today" && <span className="tabular-nums">{fmtDate(t.dueDate, "EEE d MMM")}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HabitsToday({ habits, today }: { habits: any[]; today?: string }) {
  const tick = useTick();
  const setView = useLifeOS((s) => s.setView);
  if (!habits.length || !today) return null;
  return (
    <SectionCard title="Habits" action={<LinkButton onClick={() => setView("habits")}>All habits</LinkButton>}>
      <ul className="-my-1 divide-y divide-border">
        {habits.slice(0, 6).map((h) => (
          <li key={h.id} className="flex items-center gap-3 py-2">
            <button
              role="checkbox"
              aria-checked={h.doneToday}
              aria-label={`${h.title}, today`}
              onClick={() => tick(h.id, today, !h.doneToday)}
              className={cn("flex size-7 shrink-0 items-center justify-center rounded-md border-[1.5px]", h.doneToday ? "border-primary bg-primary text-primary-foreground" : "border-now hover:bg-accent")}
            >
              {h.doneToday && <Icon name="Check" strokeWidth={3} />}
            </button>
            <span className="min-w-0 flex-1 truncate text-sm">{h.title}</span>
            <span className="flex gap-1" aria-hidden="true">
              {h.week.map((d: any) => <span key={d.day} title={fmtDate(d.day, "EEEE")} className={cn("size-2 rounded-[2px]", d.done ? "bg-primary" : "bg-muted")} />)}
            </span>
            <span className="w-20 text-right text-xs tabular-nums text-muted-foreground">{h.streak ? `${count(h.streak, h.cadence === "weekly" ? "week" : "day")}` : ""}</span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
