// Calendar-day helpers. The server runs in UTC but "today" belongs to the user,
// so the browser sends its offset (minutes, as Date#getTimezoneOffset returns).
import { addDays, addMonths, addWeeks, addYears } from "date-fns";

const MINUTE = 60_000;
export const DAY = 86_400_000;
export const TZ_HEADER = "x-tz-offset";

export function tzOffset(req: Request): number {
  const n = Number(req.headers.get(TZ_HEADER));
  return Number.isFinite(n) && Math.abs(n) <= 14 * 60 ? n : 0;
}

/** The user's calendar day for an instant, as YYYY-MM-DD. */
export function localDay(date: Date | string | number, offset = 0): string {
  return new Date(new Date(date).getTime() - offset * MINUTE).toISOString().slice(0, 10);
}

/** The instant a calendar day starts for the user. */
export function dayStart(day: string, offset = 0): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * MINUTE);
}

export function shiftDay(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

export function isDay(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value));
}

/**
 * Habit logs are stored at UTC midnight of the day they count for. Older rows
 * were stored at the server's local midnight; rounding to the nearest day reads
 * both correctly.
 */
export function habitDay(date: Date | string): string {
  return new Date(new Date(date).getTime() + DAY / 2).toISOString().slice(0, 10);
}

export type Cadence = "daily" | "weekdays" | "weekly";

const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
const weekOf = (day: string) => shiftDay(day, -((weekday(day) + 6) % 7)); // Monday

/** Length of the run that is still alive today. Today itself may be pending. */
export function currentStreak(days: Iterable<string>, today: string, cadence: Cadence = "daily"): number {
  const done = new Set(days);
  let streak = 0;

  if (cadence === "weekly") {
    const weeks = new Set([...done].map(weekOf));
    let week = weekOf(today);
    if (!weeks.has(week)) week = shiftDay(week, -7);
    for (; weeks.has(week); week = shiftDay(week, -7)) streak++;
    return streak;
  }

  const rest = (day: string) => cadence === "weekdays" && [0, 6].includes(weekday(day));
  let day = done.has(today) ? today : shiftDay(today, -1);
  while (done.has(day) || rest(day)) {
    if (done.has(day)) streak++;
    day = shiftDay(day, -1);
    if (rest(day) && ![...done].some((d) => d < day)) break; // nothing older to reach
  }
  return streak;
}

export function bestStreak(days: Iterable<string>, cadence: Cadence = "daily"): number {
  const sorted = [...new Set(days)].sort();
  return sorted.reduce((best, day) => Math.max(best, currentStreak(sorted.filter((d) => d <= day), day, cadence)), 0);
}

export type Recurrence = "daily" | "weekdays" | "weekly" | "monthly" | "yearly";
const RULES: Recurrence[] = ["daily", "weekdays", "weekly", "monthly", "yearly"];
export const isRecurring = (rule: unknown): rule is Recurrence => RULES.includes(rule as Recurrence);

/** First occurrence after `from` that is also after `now`. */
export function nextOccurrence(from: Date, rule: Recurrence, now = new Date()): Date {
  const step = (n: number): Date => {
    if (rule === "weekly") return addWeeks(from, n);
    if (rule === "monthly") return addMonths(from, n); // from the original day, so the 31st does not drift
    if (rule === "yearly") return addYears(from, n);
    return addDays(from, n);
  };
  for (let n = 1; n < 4000; n++) {
    const next = step(n);
    if (next <= now) continue;
    if (rule === "weekdays" && [0, 6].includes(next.getDay())) continue;
    return next;
  }
  return addDays(now, 1);
}
