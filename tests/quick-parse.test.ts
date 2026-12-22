import { describe, expect, test } from "bun:test";
import { parseQuick } from "../src/lib/quick-parse";

const now = new Date(2026, 5, 10, 14, 0); // Wednesday 10 June 2026, 14:00
const parse = (s: string) => {
  const r = parseQuick(s, now);
  const d = r.dueDate;
  return { ...r, due: d && [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].join(" ") };
};

describe("parseQuick", () => {
  test.each([
    ["Pay rent tomorrow at 9:30am !high #home every month", "Pay rent", "2026 6 11 9 30"],
    ["Call Sam friday", "Call Sam", "2026 6 12 9 0"],
    ["Ship it next wed", "Ship it", "2026 6 17 9 0"],
    ["Dentist on 3rd of", "Dentist on 3rd of", null],
    ["Dentist 14 july 15:45", "Dentist", "2026 7 14 15 45"],
    ["Birthday jan 2", "Birthday", "2027 1 2 9 0"],
    ["Renew passport 2027-03-01", "Renew passport", "2027 3 1 9 0"],
    ["Water plants in 3 days", "Water plants", "2026 6 13 9 0"],
    ["Film night tonight", "Film night", "2026 6 10 20 0"],
    ["Stretch at 8am", "Stretch", "2026 6 11 8 0"],
    ["Stretch at 6pm", "Stretch", "2026 6 10 18 0"],
    ["Plan sprint next week", "Plan sprint", "2026 6 15 9 0"],
  ])("%s", (input, title, due) => {
    expect(parse(input)).toMatchObject({ title, due });
  });

  test("reads priority, tags and repeats", () => {
    expect(parse("Pay rent !high #Home #bills every month")).toMatchObject({
      title: "Pay rent", priority: 3, tagNames: ["home", "bills"], recurring: "monthly", due: "2026 6 10 9 0",
    });
    expect(parse("Gym every monday")).toMatchObject({ title: "Gym", recurring: "weekly", due: "2026 6 15 9 0" });
  });

  test("leaves ordinary words alone", () => {
    for (const s of ["The cat sat down", "Enjoy the sun", "Buy 12 eggs", "Read chapter 3", "It may rain", "Issue #", "feb 31 report", "Wow! nice"]) {
      expect(parse(s)).toMatchObject({ title: s, due: null, priority: 0, tagNames: [], recurring: null });
    }
  });

  test("keeps the text when nothing else is left", () => {
    expect(parse("tomorrow").title).toBe("tomorrow");
  });
});
