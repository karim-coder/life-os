"use client";

import { useState } from "react";
import { addDays, format, nextMonday } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** Pick a day without dragging: used to move tasks and to snooze inbox items. */
export function WhenMenu({ children, onPick, allowNone, includeToday = true }: {
  children: React.ReactNode;
  onPick: (day: Date | null) => void;
  allowNone?: boolean;
  includeToday?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const options: [string, Date | null][] = [
    ...(includeToday ? [["Today", now] as [string, Date]] : []),
    ["Tomorrow", addDays(now, 1)],
    ["Next Monday", nextMonday(now)],
    ["In a month", addDays(now, 30)],
    ...(allowNone ? [["No date", null] as [string, null]] : []),
  ];
  const pick = (day: Date | null) => {
    setOpen(false);
    onPick(day);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="end" className="w-56 p-1">
        {options.map(([name, day]) => (
          <button key={name} onClick={() => pick(day)} className="flex w-full justify-between rounded px-2.5 py-1.5 text-left text-sm hover:bg-accent">
            {name}
            {day && <span className="text-muted-foreground">{format(day, "d MMM")}</span>}
          </button>
        ))}
        <label className="mt-1 flex items-center justify-between gap-2 border-t border-border px-2.5 py-2 text-sm">
          Pick a day
          <input
            type="date"
            min={format(includeToday ? now : addDays(now, 1), "yyyy-MM-dd")}
            className="rounded border border-input bg-background px-1.5 py-0.5 text-sm"
            onChange={(e) => {
              const d = e.target.valueAsDate;
              if (d && d.getUTCFullYear() > 2000) pick(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
            }}
          />
        </label>
      </PopoverContent>
    </Popover>
  );
}
