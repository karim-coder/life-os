import { describe, expect, test } from "bun:test";
import { bestStreak, currentStreak, habitDay, localDay, nextOccurrence, shiftDay } from "@/lib/days";

describe("calendar days", () => {
  test("use the user's offset, not the server's", () => {
    const instant = "2026-03-10T02:30:00Z";
    expect(localDay(instant, 0)).toBe("2026-03-10");
    expect(localDay(instant, 300)).toBe("2026-03-09"); // New York
    expect(localDay("2026-03-10T22:00:00Z", -270)).toBe("2026-03-11"); // Kabul
  });

  test("habit logs stored at a server's local midnight keep their day", () => {
    expect(habitDay("2026-03-10T00:00:00Z")).toBe("2026-03-10");
    expect(habitDay("2026-03-09T19:30:00Z")).toBe("2026-03-10"); // midnight in Kabul
    expect(habitDay("2026-03-10T08:00:00Z")).toBe("2026-03-10"); // midnight in Los Angeles
  });
});

describe("streaks", () => {
  const today = "2026-03-11"; // Wednesday
  const back = (...n: number[]) => n.map((i) => shiftDay(today, -i));

  test("count back from today", () => expect(currentStreak(back(0, 1, 2), today)).toBe(3));
  test("stay alive while today is still open", () => expect(currentStreak(back(1, 2), today)).toBe(2));
  test("end after a missed day", () => expect(currentStreak(back(2, 3, 4), today)).toBe(0));
  test("are zero with no logs", () => {
    expect(currentStreak([], today)).toBe(0);
    expect(currentStreak([], "2026-03-15", "weekdays")).toBe(0); // a Sunday
  });
  test("skip weekends for weekday habits", () => {
    expect(currentStreak(["2026-03-05", "2026-03-06", "2026-03-09", "2026-03-10"], today, "weekdays")).toBe(4);
  });
  test("count weeks for weekly habits", () => {
    expect(currentStreak(["2026-03-03", "2026-02-24"], today, "weekly")).toBe(2);
  });
  test("remember the best run", () => expect(bestStreak(back(0, 5, 6, 7, 8))).toBe(4));
});

describe("recurrence", () => {
  const now = new Date("2026-03-11T12:00:00Z");
  test("monthly dates do not drift", () => {
    expect(nextOccurrence(new Date("2026-01-31T09:00:00Z"), "monthly", now).toISOString().slice(0, 10)).toBe("2026-03-31");
  });
  test("always lands in the future", () => {
    expect(+nextOccurrence(new Date("2020-01-01T09:00:00Z"), "weekly", now)).toBeGreaterThan(+now);
  });
  test("weekday rule skips the weekend", () => {
    const next = nextOccurrence(new Date("2026-03-13T12:00:00Z"), "weekdays", new Date("2026-03-13T13:00:00Z"));
    expect(next.getDay()).toBe(1);
  });
});
