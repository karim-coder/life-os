import { format, formatDistanceToNow, isToday, isTomorrow, isYesterday, parseISO, differenceInCalendarDays } from "date-fns";

export function fmtDate(d: string | Date | null | undefined, fmt = "d MMM") {
  if (!d) return "";
  const date = typeof d === "string" ? parseISO(d) : d;
  if (isNaN(date.getTime())) return "";
  return format(date, fmt);
}

export function fmtRelative(d: string | Date | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? parseISO(d) : d;
  if (isNaN(date.getTime())) return "";
  return formatDistanceToNow(date, { addSuffix: true });
}

export function smartDate(d: string | Date | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? parseISO(d) : d;
  if (isNaN(date.getTime())) return "";
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  if (isYesterday(date)) return "Yesterday";
  const diff = differenceInCalendarDays(date, new Date());
  if (diff > 0 && diff < 7) return format(date, "EEEE");
  if (diff > 0 && diff < 30) return `In ${diff} days`;
  if (diff < 0 && diff > -30) return `${Math.abs(diff)} days ago`;
  return format(date, date.getFullYear() === new Date().getFullYear() ? "d MMM" : "d MMM yyyy");
}

export function dateColor(d: string | Date | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? parseISO(d) : d;
  if (isNaN(date.getTime())) return "";
  const diff = differenceInCalendarDays(date, new Date());
  if (diff < 0) return "text-destructive";
  if (diff === 0) return "text-now";
  if (diff <= 2) return "text-foreground";
  return "text-muted-foreground";
}

export function toISODate(d: Date) {
  return d.toISOString();
}

export function fromDateInput(v: string): string | undefined {
  if (!v) return undefined;
  const d = new Date(v);
  if (isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export function toDateInput(d: string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? parseISO(d) : d;
  if (isNaN(date.getTime())) return "";
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

/** The user's calendar day as YYYY-MM-DD, which is how habit days are stored. */
export function dayKey(d: Date | string | number = new Date()): string {
  return format(new Date(d), "yyyy-MM-dd");
}

/** Whole days from today: negative is overdue, 0 is today. */
export function daysFromToday(d: Date | string): number {
  return differenceInCalendarDays(new Date(d), new Date());
}

/** Moves a date to another day and keeps its time (9:00 if it had none). */
export function onDay(day: Date, time?: string | null): string {
  const t = time ? new Date(time) : null;
  const out = new Date(day);
  out.setHours(t ? t.getHours() : 9, t ? t.getMinutes() : 0, 0, 0);
  return out.toISOString();
}
