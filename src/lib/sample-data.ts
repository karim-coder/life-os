// Sample life used by the demo account and "Load sample data" in Settings.
// Everything is written in a few bulk inserts, so it is quick on remote databases.
import { randomUUID } from "crypto";
import { db } from "./db";
import { ensureDomains } from "./ownership";
import { DAY, shiftDay } from "./days";

type Row = Record<string, any>;

export async function seedSampleData(userId: string) {
  const domain = Object.fromEntries((await ensureDomains()).map((d) => [d.key, d.id]));
  const day = (n: number, h = 9, m = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    d.setHours(h, m, 0, 0);
    return d;
  };

  const projects = {
    japan: { name: "Two weeks in Japan", description: "Tokyo, Kyoto and Osaka in cherry blossom season.", color: "#9a5783", icon: "Plane", domain: "creativity", target: 120 },
    race: { name: "Run a half-marathon", description: "Twelve weeks from 5 km to 21 km, without getting hurt.", color: "#e56e73", icon: "HeartPulse", domain: "health", target: 90 },
    studio: { name: "Open the ceramics shop", description: "A small online shop for the pieces piling up in the garage.", color: "#2ca962", icon: "Rocket", domain: "wealth", target: 60 },
    debt: { name: "Pay off the credit card", description: "Clear the balance, then build an emergency fund.", color: "#2ca962", icon: "TrendingUp", domain: "wealth", target: 200 },
    books: { name: "Read 24 books this year", description: "Two a month, at least one of them fiction.", color: "#3c77cc", icon: "BookOpen", domain: "growth", target: 180 },
  };
  const projectId = Object.fromEntries(Object.keys(projects).map((k) => [k, randomUUID()])) as Record<keyof typeof projects, string>;

  const items: Row[] = [];
  const tagNames = new Set<string>();
  const itemTags: { itemId: string; tag: string }[] = [];
  function add(type: string, title: string, dom: string, { meta, tags = [], project, ...rest }: Row = {}) {
    const id = randomUUID();
    items.push({
      id, userId, type, title, status: "active",
      domainId: domain[dom],
      projectId: project ? projectId[project as keyof typeof projects] : null,
      metadata: meta ? JSON.stringify(meta) : null,
      // Spread over the last weeks, and always before the item was finished.
      createdAt: rest.completedAt ? new Date(+(rest.completedAt as Date) - 3 * DAY) : day(-1 - ((items.length * 11) % 45)),
      ...rest,
    });
    for (const tag of tags as string[]) {
      tagNames.add(tag);
      itemTags.push({ itemId: id, tag });
    }
    return id;
  }

  // Tasks
  const flights = add("task", "Book flights to Tokyo", "time_action", { project: "japan", priority: 3, dueDate: day(0, 17), tags: ["travel"] });
  add("task", "Compare rail pass options", "time_action", { project: "japan", priority: 2, dueDate: day(4) });
  add("task", "Renew passport", "admin", { project: "japan", status: "done", priority: 4, dueDate: day(-5), completedAt: day(-5) });
  const longRun = add("task", "Long run, 12 km easy", "health", { project: "race", priority: 2, dueDate: day(1, 7), tags: ["running"] });
  add("task", "Replace running shoes", "health", { project: "race", priority: 1, dueDate: day(9), tags: ["errand"] });
  add("task", "Tempo run, 6 km", "health", { project: "race", status: "done", dueDate: day(-2), completedAt: day(-2, 8), tags: ["running"] });
  add("task", "Photograph the first twelve pieces", "wealth", { project: "studio", priority: 4, dueDate: day(0, 15) });
  add("task", "Set up payments", "wealth", { project: "studio", priority: 3, dueDate: day(3) });
  add("task", "Write the shop's about page", "wealth", { project: "studio", status: "done", dueDate: day(-1), completedAt: day(-1, 16) });
  add("task", "Order shipping boxes", "wealth", { project: "studio", status: "done", dueDate: day(-4), completedAt: day(-3, 12), tags: ["errand"] });
  add("task", "Pay the credit card bill", "wealth", { project: "debt", priority: 4, dueDate: day(-1, 12), meta: { recurring: "monthly" } });
  add("task", "Cancel the unused gym membership", "wealth", { project: "debt", priority: 1, dueDate: day(7) });
  add("task", "Water the plants", "admin", { dueDate: day(0, 19), meta: { recurring: "weekly" }, tags: ["home"] });
  add("task", "Replace the kitchen filter", "admin", { priority: 1, dueDate: day(6), tags: ["home"] });
  add("task", "Sort out the photo library", "creativity", { tags: ["someday"] });

  // Habits, with a believable half-year behind them
  const habits: [string, string, string, Row, number][] = [
    ["meditate", "Meditate", "mind_soul", { cadence: "daily", target: 10, unit: "min" }, 0.82],
    ["run", "Run or walk", "health", { cadence: "daily", target: 5, unit: "km" }, 0.55],
    ["read", "Read", "growth", { cadence: "daily", target: 20, unit: "pages" }, 0.74],
    ["water", "Drink two litres of water", "health", { cadence: "daily", target: 2, unit: "L" }, 0.9],
    ["pages", "Morning pages", "mind_soul", { cadence: "weekdays", target: 1, unit: "entry" }, 0.5],
  ];
  const habitId: Record<string, string> = {};
  const logs: Row[] = [];
  // The same calendar day that day(0) falls on, whatever the server's time zone.
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10);
  habits.forEach(([key, title, dom, meta, rate], h) => {
    habitId[key] = add("habit", title, dom, { meta, project: key === "read" ? "books" : key === "run" ? "race" : undefined, createdAt: day(-182) });
    for (let i = 0; i < 182; i++) {
      const date = shiftDay(today, -i);
      const roll = Math.abs(Math.sin((i + 1) * 12.9898 + (h + 1) * 78.233) * 43758.5453) % 1; // stable pseudo-random
      const recentRun = i > 0 && i <= 2 + h * 2;
      const warmingUp = i > 120 ? 0.6 : 1;
      if (i === 0 ? h === 0 || h === 3 : recentRun || roll < rate * warmingUp) {
        logs.push({ itemId: habitId[key], date: new Date(`${date}T00:00:00Z`), value: 1 });
      }
    }
  });

  // Journals and notes
  const money = add("journal", "Thinking about money again", "mind_soul", { project: "debt", scheduledAt: day(-2, 21), content: "The balance is still there, but this is the first month it went down. Cooking at home three nights a week is doing more than I expected." });
  const goodRun = add("journal", "A good run", "mind_soul", { project: "race", scheduledAt: day(-1, 8), meta: { mood: 5 }, content: "Ten kilometres without stopping, and the last two felt easy.\n\nI kept waiting for the wall and it never came. Cold air, empty path, one very serious dog. Around kilometre seven I noticed I had stopped thinking about the shop.\n\n**What helped**\n\n- Slept well all week\n- Started slower than felt natural\n- Left the phone at home\n\nI think these are connected. Same route on Thursday, two kilometres longer." });
  add("journal", "Is anyone going to buy this?", "mind_soul", { project: "studio", scheduledAt: day(-3, 22), content: "Doubts about the shop. Then Priya asked if she could buy the blue bowl. One is not zero." });
  add("journal", "First snow", "mind_soul", { scheduledAt: new Date(new Date().setFullYear(new Date().getFullYear() - 1)), content: "Walked home the long way. Nothing happened and it was a very good day." });
  const areas = add("note", "Where to stay in Tokyo", "creativity", { project: "japan", tags: ["travel"], content: "- **Shinjuku**: lively, easy trains\n- **Asakusa**: quieter, older streets\n- **Shimokitazawa**: small shops, good coffee" });
  add("note", "Pricing the bowls", "wealth", { project: "studio", content: "Materials + glaze + two hours of work. Small 28, medium 42, large 60. Shipping separate." });
  const plan = add("note", "Training plan", "health", { project: "race", tags: ["running"], content: "Weeks 1–4: easy base.\nWeeks 5–8: one tempo run a week.\nWeeks 9–12: long runs, then taper." });

  // Money
  add("finance", "Salary", "wealth", { dueDate: day(5), meta: { kind: "income", amount: 4200, recurring: "monthly" } });
  add("finance", "Rent", "wealth", { dueDate: day(2), meta: { kind: "expense", amount: 1450, recurring: "monthly" } });
  add("finance", "Music streaming", "wealth", { dueDate: day(8), meta: { kind: "expense", amount: 11.99, recurring: "monthly", subscription: true } });
  add("finance", "Film streaming", "wealth", { dueDate: day(12), meta: { kind: "expense", amount: 15.99, recurring: "monthly", subscription: true } });
  add("finance", "Groceries", "wealth", { dueDate: day(1), meta: { kind: "expense", amount: 85, recurring: "weekly" } });
  const fund = add("finance", "Emergency fund", "wealth", { meta: { kind: "goal", amount: 10000, current: 3200 } });

  // Health, people, learning, play
  add("symptom", "Mild headache", "health", { scheduledAt: day(-1, 16), meta: { severity: 2 } });
  add("medication", "Vitamin D", "health", { meta: { dose: "1000 IU", frequency: "daily" } });
  add("event", "Dentist", "health", { scheduledAt: day(11, 10), meta: { location: "Station Road" } });
  add("contact", "Sarah Chen", "network", { meta: { relationship: "close friend", birthday: "1992-04-18", lastContact: day(-12).toISOString() } });
  add("contact", "Marcus Rivera", "network", { meta: { relationship: "mentor", lastContact: day(-30).toISOString() } });
  add("contact", "Priya Patel", "network", { meta: { relationship: "colleague", lastContact: day(-3).toISOString() } });
  add("event", "Dinner with Sarah", "network", { scheduledAt: day(3, 19) });
  add("bookmark", "Atomic Habits", "growth", { project: "books", meta: { author: "James Clear", medium: "book", status: "reading", rating: 4, currentPage: 180, totalPages: 320 } });
  add("bookmark", "Deep Work", "growth", { project: "books", status: "done", completedAt: day(-20), meta: { author: "Cal Newport", medium: "book", status: "finished", rating: 5 } });
  add("bookmark", "Piranesi", "growth", { project: "books", meta: { author: "Susanna Clarke", medium: "book", status: "queued" } });
  add("bookmark", "Spirited Away", "creativity", { status: "done", completedAt: day(-8), meta: { medium: "movie", status: "finished", rating: 5, author: "Hayao Miyazaki" } });
  add("bookmark", "Past Lives", "creativity", { meta: { medium: "movie", status: "queued", author: "Celine Song" } });
  const vision = add("vision", "Live with intention", "mind_soul", { content: "More days that were chosen, fewer that just happened." });
  add("affirmation", "I can do hard things slowly", "mind_soul");
  add("affirmation", "Progress over perfection", "mind_soul");
  const goal = add("goal", "Finish a half-marathon", "health", { project: "race", dueDate: day(90), meta: { measure: "21 km" } });
  add("milestone", "Shop name chosen", "wealth", { project: "studio", status: "done", completedAt: day(-6), scheduledAt: day(-6) });
  add("document", "Home insurance", "admin", { content: "Renews in March. Policy number is in the blue folder." });

  // Waiting in the inbox
  add("idea", "Glaze that looks like wet stone", "creativity", { status: "inbox", domainId: null });
  add("note", "Ask about the savings account rate", "wealth", { status: "inbox", domainId: null });
  add("task", "Reply to the landlord about the lease", "admin", { status: "inbox", domainId: null });

  const link = (fromId: string, toId: string) => ({ fromId, toId, type: "related" });
  // Moods lift on days with a run, so Insights has a pattern to find.
  const ran = new Set(logs.filter((l) => l.itemId === habitId.run).map((l) => (l.date as Date).toISOString().slice(0, 10)));
  const moods = Array.from({ length: 14 }, (_, i) => (ran.has(shiftDay(today, i - 14)) ? [4, 5, 4, 4] : [3, 2, 3, 4])[i % 4]);
  const reviews: Row[] = moods.map((mood, i) => ({
    userId, type: "daily", date: day(i - 14, 12), status: "completed", mood,
    energy: Math.min(5, Math.max(1, mood + ((i % 3) - 1))),
    ...(i === 13
      ? { wins: "Finished the about page.", challenges: "Phone kept pulling me away.", learnings: "Put the phone in the other room.", gratitude: "A friend who asks how the shop is going." }
      : {}),
  }));
  reviews.push({
    userId, type: "weekly", date: day(-4, 20), status: "completed", weekStart: day(-10), weekEnd: day(-4), mood: 4, energy: 3,
    wins: "Ran three times and read most of a book.", challenges: "Takeaway twice.", learnings: "Cooking on Sunday makes the week easier.",
    gratitude: "Marcus's advice.", priorities: JSON.stringify(["Photograph the first pieces", "Book the flights", "Three runs"]),
  });

  const tags = [...tagNames].map((name) => ({ id: randomUUID(), userId, name }));
  const tagId = Object.fromEntries(tags.map((t) => [t.name, t.id]));

  await db.$transaction([
    db.project.createMany({
      data: Object.entries(projects).map(([k, { domain: dom, target, ...p }]) => ({
        ...p, id: projectId[k as keyof typeof projects], userId, domainId: domain[dom], targetDate: day(target),
      })),
    }),
    db.item.createMany({ data: items as any }),
    db.tag.createMany({ data: tags }),
    db.tagOnItem.createMany({ data: itemTags.map(({ itemId, tag }) => ({ itemId, tagId: tagId[tag] })) }),
    db.habitLog.createMany({ data: logs as any }),
    db.review.createMany({ data: reviews as any }),
    db.link.createMany({
      data: [
        link(money, fund), link(goodRun, habitId.run), link(goodRun, goal), link(plan, goal), link(longRun, plan),
        link(flights, areas), link(vision, habitId.pages), link(habitId.meditate, habitId.pages),
      ],
    }),
  ]);
}
