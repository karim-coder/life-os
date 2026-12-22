import { expect, test } from "bun:test";
import { moodPatterns } from "../src/lib/patterns";

const day = (n: number) => `2026-03-${String(n).padStart(2, "0")}`;
const moods = new Map(Array.from({ length: 12 }, (_, i) => [day(i + 1), i < 6 ? 4 : 2] as [string, number]));

test("compares mood on days with and without the habit", () => {
  const [p] = moodPatterns(moods, [{ id: "a", title: "Run", since: day(1), days: [1, 2, 3, 4, 5, 6].map(day) }]);
  expect(p).toMatchObject({ with: 4, without: 2, daysWith: 6, daysWithout: 6 });
});

test("says nothing when there are too few days on one side", () => {
  expect(moodPatterns(moods, [{ id: "a", title: "Run", since: day(1), days: [day(1)] }])).toEqual([]);
});

test("ignores days before the habit existed", () => {
  expect(moodPatterns(moods, [{ id: "a", title: "Run", since: day(7), days: [7, 8, 9].map(day) }])).toEqual([]);
});
