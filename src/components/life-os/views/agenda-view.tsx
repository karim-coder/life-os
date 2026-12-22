"use client";

import { useState } from "react";
import { addDays, format, isSameMonth, isToday, startOfWeek } from "date-fns";
import { useCalendar } from "@/lib/hooks";
import { onDay } from "@/lib/dates";
import { useReschedule, type CalendarEntry } from "@/lib/reschedule";
import { ITEM_TYPE_MAP } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Icon } from "../icon";
import { CheckButton } from "../item-card";
import { PageHeader } from "../layout";
import { DayBones } from "../skeletons";
import { WhenMenu } from "../when-menu";
import { entryColor, entryTime, Stepper } from "./calendar-view";

const monday = () => startOfWeek(new Date(), { weekStartsOn: 1 });

export function AgendaView() {
  const openItemDetail = useLifeOS((s) => s.openItemDetail);
  const openItemEditor = useLifeOS((s) => s.openItemEditor);
  const [start, setStart] = useState(monday);
  const [dragged, setDragged] = useState<CalendarEntry | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const reschedule = useReschedule();
  const end = addDays(start, 6);
  const { data, isLoading } = useCalendar({ from: start.toISOString(), to: new Date(+addDays(start, 7) - 1).toISOString() });
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const items: CalendarEntry[] = [...(data?.days?.[format(date, "yyyy-MM-dd")] ?? [])];
    return { date, items: items.sort((a, b) => entryTime(a).localeCompare(entryTime(b))) };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${format(start, isSameMonth(start, end) ? "d" : "d MMMM")} to ${format(end, "d MMMM")}`}
        subtitle="Drag something to another day, or use its calendar button."
        actions={<Stepper label="week" today="This week" onToday={() => setStart(monday())} onStep={(n) => setStart(addDays(start, n * 7))} />}
      />
      <div className={cn("grid gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-7")} aria-busy={isLoading}>
        {days.map(({ date, items }, i) => (
          <section
            key={+date}
            aria-label={format(date, "EEEE d MMMM")}
            onDragOver={(e) => { if (dragged) { e.preventDefault(); setOver(i); } }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
            onDrop={(e) => { e.preventDefault(); if (dragged) reschedule(dragged, date); setOver(null); setDragged(null); }}
            className={cn("group/day min-w-0 bg-card p-3 lg:min-h-[420px]", over === i && "bg-accent")}
          >
            <header className="mb-2 flex items-center gap-2 lg:mb-3">
              <span className={cn("font-display text-xl font-semibold tabular-nums", isToday(date) && "rounded-md bg-now-fill px-1.5 text-black")}>{format(date, "d")}</span>
              <span className="text-sm text-muted-foreground">{format(date, "EEE")}</span>
              <button aria-label={`Add to ${format(date, "EEEE")}`} onClick={() => openItemEditor({ type: "task", status: "active", dueDate: onDay(date) })} className="ml-auto flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                <Icon name="Plus" />
              </button>
            </header>
            {isLoading && <DayBones />}
            <ul className="space-y-1.5">
              {items.map((it) => {
                const done = it.status === "done";
                return (
                  <li key={it.id + it._dateField} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", it.title); setDragged(it); }} onDragEnd={() => { setDragged(null); setOver(null); }} className="group/item cursor-grab rounded-md bg-background p-2">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="size-2 shrink-0 rounded-[2px]" style={{ background: entryColor(it) }} />
                      <span className="tabular-nums">{entryTime(it)}</span>
                      <WhenMenu onPick={(d) => d && reschedule(it, d)}>
                        <button aria-label={`Move ${it.title}`} className="ml-auto flex size-6 items-center justify-center rounded opacity-100 hover:bg-accent hover:text-foreground lg:opacity-0 lg:focus-visible:opacity-100 lg:group-hover/item:opacity-100"><Icon name="CalendarClock" className="h-3.5 w-3.5" /></button>
                      </WhenMenu>
                    </div>
                    <div className="mt-1 flex items-start gap-2">
                      {ITEM_TYPE_MAP[it.type]?.completable && <span className="flex pt-px"><CheckButton item={it} /></span>}
                      <button onClick={() => openItemDetail(it.id)} className={cn("min-w-0 flex-1 text-left text-sm leading-snug hyphens-auto break-words hover:underline", done && "text-muted-foreground line-through")}>
                        {it.title}
                        {it.metadata?.amount != null && <span className="block text-xs tabular-nums text-muted-foreground">${Number(it.metadata.amount).toLocaleString()}</span>}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
