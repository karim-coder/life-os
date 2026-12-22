// Reads dates, priority, tags and repeats out of a line such as
// "Pay rent tomorrow at 9am !high #home every month".
import { addDays, addMonths, addWeeks, getDay, isValid, set, startOfDay } from "date-fns";
import type { Recurrence } from "./days";

export interface QuickItem {
  title: string;
  dueDate: Date | null;
  priority: number;
  tagNames: string[];
  recurring: Recurrence | null;
}

export const DEFAULT_HOUR = 9;

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAY_WORD = "sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs(?:day)?)?|fri(?:day)?|sat(?:urday)?";
const MONTH_WORD =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const PRIORITIES: Record<string, number> = { low: 1, medium: 2, med: 2, high: 3, urgent: 4, "1": 1, "2": 2, "3": 3, "4": 4 };
const REPEATS: Record<string, Recurrence> = {
  day: "daily", daily: "daily", weekday: "weekdays", weekdays: "weekdays", week: "weekly", weekly: "weekly",
  month: "monthly", monthly: "monthly", year: "yearly", yearly: "yearly",
};

export function parseQuick(input: string, now = new Date()): QuickItem {
  let text = ` ${input} `;
  let day: Date | null = null;
  let time: { hours: number; minutes: number } | null = null;
  let priority = 0;
  let recurring: Recurrence | null = null;
  const tagNames: string[] = [];
  const today = startOfDay(now);

  /** Runs `apply` on the first match; the words are removed only if it returns true. */
  const take = (pattern: string, apply: (m: RegExpMatchArray) => boolean) => {
    const m = text.match(new RegExp(`(?<=\\s)(?:${pattern})(?=[\\s,.!?])`, "i"));
    if (m && apply(m)) text = `${text.slice(0, m.index)} ${text.slice(m.index! + m[0].length)}`;
  };
  const onDay = (d: Date) => {
    if (day || !isValid(d)) return false;
    day = d;
    return true;
  };
  const nextWeekday = (word: string, skipToday: boolean) => {
    const target = DAYS.findIndex((d) => d.startsWith(word.slice(0, 3).toLowerCase()));
    return addDays(today, (target - getDay(today) + 7) % 7 || (skipToday ? 7 : 0));
  };
  const onDate = (y: string | undefined, month: number, date: number) => {
    const at = (year: number) => {
      const d = new Date(year, month, date);
      return d.getMonth() === month && d.getDate() === date ? d : new Date(NaN);
    };
    if (y) return onDay(at(Number(y)));
    const d = at(now.getFullYear());
    return onDay(isValid(d) && d < today ? at(now.getFullYear() + 1) : d);
  };

  text = text.replace(/(?<=\s)#([\p{L}\p{N}][\p{L}\p{N}_/-]*)/gu, (_, tag) => {
    tagNames.push(tag.toLowerCase());
    return " ";
  });
  take("!(low|medium|med|high|urgent|[1-4])", (m) => ((priority = PRIORITIES[m[1].toLowerCase()]), true));

  take(`every (weekday|day|week|month|year|${DAY_WORD})|(daily|weekdays|weekly|monthly|yearly)`, (m) => {
    const word = (m[1] ?? m[2]).toLowerCase();
    recurring = REPEATS[word] ?? "weekly";
    if (!REPEATS[word]) onDay(nextWeekday(word, false));
    return true;
  });

  take("(\\d{4})-(\\d{2})-(\\d{2})", (m) => onDate(m[1], Number(m[2]) - 1, Number(m[3])));
  take(`(?:on |by )?(${MONTH_WORD}) (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?`, (m) =>
    onDate(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()), Number(m[2])));
  take(`(?:on |by )?(\\d{1,2})(?:st|nd|rd|th)? (${MONTH_WORD})(?: (\\d{4}))?`, (m) =>
    onDate(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), Number(m[1])));
  take("(?:by )?(today|tonight|tomorrow|tmrw)", (m) => {
    const word = m[1].toLowerCase();
    if (word === "tonight") time = { hours: 20, minutes: 0 };
    return onDay(word.startsWith("tom") || word === "tmrw" ? addDays(today, 1) : today);
  });
  take("in (\\d{1,3}|an?|one|two|three) (day|week|month)s?", (m) => {
    const n = { a: 1, an: 1, one: 1, two: 2, three: 3 }[m[1].toLowerCase()] ?? Number(m[1]);
    const add = { day: addDays, week: addWeeks, month: addMonths }[m[2].toLowerCase() as "day" | "week" | "month"];
    return onDay(add(today, n));
  });
  take("next (week|month)", (m) => onDay(m[1].toLowerCase() === "week" ? nextWeekday("monday", true) : addMonths(today, 1)));
  take(`(?:on |by |this )?(next )?(${DAY_WORD})`, (m) => {
    // "sat", "sun", "wed" and "mon" are also ordinary words; short forms need a lead-in.
    if (m[2].length < 6 && !/^(on|by|this|next) /i.test(m[0])) return false;
    return onDay(nextWeekday(m[2], true));
  });

  take("(?:at )?(\\d{1,2})(?::(\\d{2}))? ?(am|pm)|(?:at )?([01]?\\d|2[0-3]):([0-5]\\d)", (m) => {
    const h = Number(m[1] ?? m[4]);
    const minutes = Number(m[2] ?? m[5] ?? 0);
    if (m[3] && (h < 1 || h > 12 || minutes > 59)) return false;
    time = { hours: m[3] ? (h % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0) : h, minutes };
    return true;
  });

  if (!day && time) day = set(today, time) > now ? today : addDays(today, 1);
  if (!day && recurring) day = today;
  const title = text.replace(/\s+/g, " ").replace(/ ([,.!?])/g, "$1").trim();
  return {
    title: title || input.trim(),
    dueDate: day ? set(day, time ?? { hours: DEFAULT_HOUR, minutes: 0 }) : null,
    priority,
    tagNames: [...new Set(tagNames)],
    recurring,
  };
}
