"use client";

import { useState } from "react";
import { addDays } from "date-fns";
import { useItems, useUpdateItem } from "@/lib/hooks";
import { DOMAINS } from "@/lib/constants";
import { fmtDate, daysFromToday, onDay } from "@/lib/dates";
import { toast, notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { PageHeader } from "../layout";
import { CardBones } from "../skeletons";
import { ItemCard } from "../item-card";
import { QuickLine } from "../quick-line";
import { WhenMenu } from "../when-menu";
import { Icon } from "../icon";

const COLUMNS = [
  { key: "today", name: "Today", empty: "Nothing due. Drag a task here to plan your day.", drop: () => new Date() },
  { key: "week", name: "Next 7 days", empty: "Nothing planned for the week ahead.", drop: () => addDays(new Date(), 1) },
  { key: "later", name: "Later", empty: "Nothing further out.", drop: () => addDays(new Date(), 8) },
  { key: "none", name: "No date", empty: "Every task has a date.", drop: () => null },
];

const columnOf = (task: any) => {
  if (!task.dueDate) return "none";
  const n = daysFromToday(task.dueDate);
  return n <= 0 ? "today" : n <= 7 ? "week" : "later";
};

export function TasksView() {
  const { data, isLoading } = useItems({ type: "task", status: "active" });
  const update = useUpdateItem();
  const [domain, setDomain] = useState("");
  const [dragging, setDragging] = useState<any>(null);
  const [over, setOver] = useState("");

  const tasks = (data?.items ?? [])
    .filter((t) => !domain || t.domain?.key === domain)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "") || b.priority - a.priority);

  async function move(task: any, day: Date | null) {
    const before = task.dueDate;
    const save = (dueDate: string | null) => update.mutateAsync({ id: task.id, dueDate });
    try {
      const dueDate = day && onDay(day, before);
      await save(dueDate);
      toast.success(dueDate ? `Moved to ${fmtDate(dueDate, "EEEE d MMMM")}` : "Date removed", {
        description: task.title,
        action: { label: "Undo", onClick: () => save(before).catch(() => notify.error("Could not undo that")) },
      });
    } catch (e) {
      notify.error(e instanceof Error ? e.message : "Could not move that task");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        subtitle="Move a task with its calendar button, or drag it to another column."
        actions={
          <select value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Filter by life domain" className="h-9 rounded-md border border-input bg-card px-2.5 text-sm">
            <option value="">All domains</option>
            {DOMAINS.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
          </select>
        }
      />
      <QuickLine />
      <div className="grid gap-x-4 gap-y-8 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const list = tasks.filter((t) => columnOf(t) === col.key);
          const overdue = col.key === "today" ? list.filter((t) => daysFromToday(t.dueDate) < 0).length : 0;
          return (
            <section
              key={col.key}
              aria-label={col.name}
              onDragOver={(e) => { if (dragging) { e.preventDefault(); setOver(col.key); } }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(""); }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging && columnOf(dragging) !== col.key) move(dragging, col.drop());
                setOver("");
                setDragging(null);
              }}
              className={cn("rounded-lg md:min-h-64", over === col.key && "outline-2 outline-offset-4 outline-primary")}
            >
              <h2 className="mb-2.5 flex items-baseline gap-2 border-b border-border pb-2 text-base font-semibold">
                {col.key === "today" && <span className="size-2 self-center rounded-full bg-now-fill" />}
                {col.name}
                <span className="font-sans text-sm font-normal tabular-nums text-muted-foreground">{isLoading ? "" : list.length}</span>
                {overdue > 0 && <span className="ml-auto font-sans text-sm font-normal text-destructive">{overdue} overdue</span>}
              </h2>
              <div className="space-y-2">
                {isLoading
                  ? [0, 1, 2, 3].map((i) => <CardBones key={i} className="xl:h-24" />)
                  : list.map((t) => (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.title); setDragging(t); }}
                        onDragEnd={() => { setDragging(null); setOver(""); }}
                        className={cn("relative cursor-grab", dragging?.id === t.id && "opacity-40")}
                      >
                        <ItemCard item={t} showProject className="pr-10" />
                        <WhenMenu allowNone onPick={(day) => move(t, day)}>
                          <button aria-label={`Move ${t.title}`} className="absolute right-1.5 top-1.5 z-20 rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                            <Icon name="CalendarClock" />
                          </button>
                        </WhenMenu>
                      </div>
                    ))}
                {!isLoading && !list.length && <p className="py-3 text-sm text-muted-foreground">{col.empty}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
