"use client";

import { useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek } from "date-fns";
import { useCalendar } from "@/lib/hooks";
import { DOMAINS, DOMAIN_MAP, ITEM_TYPES, ITEM_TYPE_MAP } from "@/lib/constants";
import { onDay } from "@/lib/dates";
import { useReschedule, type CalendarEntry } from "@/lib/reschedule";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "../icon";
import { FilterChip, PageHeader, SectionCard } from "../layout";
import { QuickLine } from "../quick-line";

const NONE = "#7d8580";
export const entryColor = (it: any) => DOMAIN_MAP[it.domain?.key]?.color ?? NONE;

export function Stepper({ label, onStep, onToday, today }: { label: string; onStep: (n: number) => void; onToday: () => void; today: string }) {
  return (
    <>
      <Button variant="outline" size="sm" onClick={onToday}>{today}</Button>
      <Button variant="outline" size="icon" className="size-8" aria-label={`Previous ${label}`} onClick={() => onStep(-1)}><Icon name="ChevronLeft" /></Button>
      <Button variant="outline" size="icon" className="size-8" aria-label={`Next ${label}`} onClick={() => onStep(1)}><Icon name="ChevronRight" /></Button>
    </>
  );
}

export function CalendarView() {
  const { calendarLayers, toggleLayer, calendarLayerMode, setCalendarLayerMode, openItemDetail } = useLifeOS();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [day, setDay] = useState(() => new Date());
  const [dragged, setDragged] = useState<CalendarEntry | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const reschedule = useReschedule();

  const start = startOfWeek(month, { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });
  const { data, isLoading } = useCalendar({
    from: start.toISOString(),
    to: end.toISOString(),
    ...(calendarLayers.length ? { layers: calendarLayers.join(","), layerMode: calendarLayerMode } : {}),
  });
  const on = (d: Date): CalendarEntry[] => data?.days?.[format(d, "yyyy-MM-dd")] ?? [];
  const layers = calendarLayerMode === "domain" ? DOMAINS.map((d) => ({ id: d.key as string, name: d.name, color: d.color })) : ITEM_TYPES.map((t) => ({ id: t.type, name: t.name, color: undefined }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={format(month, "MMMM yyyy")}
        subtitle="Everything with a date. Drag something to another day to move it."
        actions={<Stepper label="month" today="Today" onToday={() => { setMonth(startOfMonth(new Date())); setDay(new Date()); }} onStep={(n) => setMonth(addMonths(month, n))} />}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className={cn("overflow-hidden rounded-lg border border-border bg-card", isLoading && "opacity-60")} aria-busy={isLoading}>
          <div className="grid grid-cols-7 border-b border-border">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-2 text-center text-sm text-muted-foreground">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-px bg-border">
            {days.map((d) => {
              const key = format(d, "yyyy-MM-dd");
              const list = on(d);
              const selected = isSameDay(d, day);
              return (
                <div
                  key={key}
                  onClick={() => setDay(d)}
                  onDragOver={(e) => { if (dragged) { e.preventDefault(); setOver(key); } }}
                  onDragLeave={() => setOver(null)}
                  onDrop={(e) => { e.preventDefault(); if (dragged) reschedule(dragged, d); setOver(null); setDragged(null); }}
                  className={cn("min-h-16 min-w-0 cursor-pointer bg-card p-1 sm:min-h-[104px] sm:p-1.5", !isSameMonth(d, month) && "bg-background", (selected || over === key) && "bg-accent")}
                >
                  <button
                    aria-label={`${format(d, "EEEE d MMMM")}, ${list.length} ${list.length === 1 ? "item" : "items"}`}
                    aria-pressed={selected}
                    className={cn("mb-1 flex size-6 items-center justify-center rounded-md text-sm tabular-nums", isToday(d) ? "bg-now-fill font-semibold text-black" : isSameMonth(d, month) ? "" : "text-muted-foreground")}
                  >
                    {format(d, "d")}
                  </button>
                  <div className="flex flex-wrap gap-1 sm:block sm:space-y-0.5">
                    {list.slice(0, 3).map((it) => (
                      <button
                        key={it.id + it._dateField}
                        draggable
                        title={it.title}
                        tabIndex={-1}
                        onDragStart={(e) => { e.dataTransfer.setData("text/plain", it.title); setDragged(it); }}
                        onDragEnd={() => { setDragged(null); setOver(null); }}
                        onClick={(e) => { e.stopPropagation(); setDay(d); if (window.innerWidth >= 640) openItemDetail(it.id); }}
                        className="flex max-w-full items-center gap-1.5 rounded text-left text-xs sm:w-full sm:px-1 sm:py-0.5 sm:hover:bg-accent"
                      >
                        <span className="size-2 shrink-0 rounded-[2px]" style={{ background: entryColor(it) }} />
                        <span className={cn("hidden truncate sm:block", it.status === "done" && "text-muted-foreground line-through")}>{it.title}</span>
                      </button>
                    ))}
                    {list.length > 3 && <span className="text-xs text-muted-foreground sm:block sm:pl-1">+{list.length - 3}<span className="hidden sm:inline"> more</span></span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <SectionCard title={format(day, "EEEE d MMMM")}>
            <QuickLine key={format(day, "yyyy-MM-dd")} defaults={{ dueDate: onDay(day) }} placeholder="Add to this day" />
            {on(day).length ? (
              <ul className="mt-2 divide-y divide-border">
                {on(day).map((it) => (
                  <li key={it.id + it._dateField}>
                    <button onClick={() => openItemDetail(it.id)} className="flex w-full items-start gap-2.5 py-2.5 text-left">
                      <span className="mt-1.5 size-2.5 shrink-0 rounded-[3px]" style={{ background: entryColor(it) }} />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm", it.status === "done" && "text-muted-foreground line-through")}>{it.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {ITEM_TYPE_MAP[it.type]?.name}, {entryTime(it)}{it.metadata?.amount ? `, $${Number(it.metadata.amount).toLocaleString()}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-muted-foreground">Nothing planned.</p>}
          </SectionCard>

          <SectionCard title="Show">
            <div className="mb-3 flex gap-1 rounded-md bg-muted p-1">
              {(["domain", "type"] as const).map((m) => (
                <button key={m} aria-pressed={calendarLayerMode === m} onClick={() => setCalendarLayerMode(m)} className={cn("flex-1 rounded py-1 text-sm", calendarLayerMode === m ? "bg-card font-medium" : "text-muted-foreground")}>
                  {m === "domain" ? "Life domain" : "Type"}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {layers.map((l) => <FilterChip key={l.id} color={l.color} on={calendarLayers.includes(l.id)} onClick={() => toggleLayer(l.id)}>{l.name}</FilterChip>)}
            </div>
            {calendarLayers.length > 0 && <button onClick={() => calendarLayers.forEach(toggleLayer)} className="mt-3 text-sm font-medium text-primary hover:underline">Show everything</button>}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function entryTime(it: CalendarEntry) {
  const date = { due: it.dueDate, scheduled: it.scheduledAt, start: it.startDate }[it._dateField];
  return format(new Date(date), "HH:mm");
}
