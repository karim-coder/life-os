import { db } from "@/lib/db";
import { ok, parseListMeta, parseMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { moodPatterns } from "@/lib/patterns";
import { currentStreak, dayStart, habitDay, localDay, shiftDay, tzOffset } from "@/lib/days";

export const dynamic = "force-dynamic";

/** What a recurring amount costs per month, so weekly and yearly items compare. */
const PER_MONTH: Record<string, number> = { weekly: 52 / 12, monthly: 1, yearly: 1 / 12 };

// GET /api/insights — aggregated data for the Insights view
export const GET = withUser(async (req, { userId }) => {
  const tz = tzOffset(req);
  const now = new Date();
  const today = localDay(now, tz);
  const since = dayStart(shiftDay(today, -29), tz);

  const [recentReviews, habits, financeRows, items, projects, journals] = await Promise.all([
    db.review.findMany({ where: { userId, date: { gte: dayStart(shiftDay(today, -89), tz) } }, orderBy: { date: "asc" } }),
    db.item.findMany({
      where: { userId, type: "habit", status: "active" },
      include: { habitLogs: { orderBy: { date: "desc" }, take: 400, select: { date: true } } },
    }),
    db.item.findMany({ where: { userId, type: "finance", status: "active" } }),
    db.item.findMany({
      where: { userId, OR: [{ createdAt: { gte: since } }, { completedAt: { gte: since } }] },
      select: { createdAt: true, completedAt: true },
    }),
    db.project.findMany({
      where: { userId, status: "active" },
      include: { items: { where: { type: "task" }, select: { status: true, dueDate: true } } },
    }),
    db.item.findMany({
      where: { userId, type: "journal", scheduledAt: { gte: dayStart(shiftDay(today, -89), tz), lte: now } },
      orderBy: { scheduledAt: "asc" },
      select: { scheduledAt: true, metadata: true },
    }),
  ]);

  // One mood per day: the daily review if there is one, otherwise the last journal entry.
  const daily = new Map<string, { mood: number | null; energy: number | null }>();
  for (const j of journals) {
    const mood = Number(parseMeta(j).metadata?.mood);
    if (mood >= 1 && mood <= 5) daily.set(localDay(j.scheduledAt!, tz), { mood, energy: null });
  }
  for (const r of recentReviews) {
    if (r.type !== "daily") continue;
    const day = localDay(r.date, tz);
    daily.set(day, { mood: r.mood ?? daily.get(day)?.mood ?? null, energy: r.energy });
  }
  const moods = new Map([...daily].flatMap(([day, d]) => (d.mood ? [[day, d.mood] as const] : [])));
  const patterns = moodPatterns(moods, habits.map((h) => {
    const days = h.habitLogs.map((l) => habitDay(l.date)).sort();
    return { id: h.id, title: h.title, since: days[0] ?? today, days };
  })).slice(0, 4);

  const moodTrend = [...daily]
    .filter(([day, d]) => day >= shiftDay(today, -29) && (d.mood || d.energy))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, d]) => ({ date, ...d }));

  const lastFourteen = Array.from({ length: 14 }, (_, i) => shiftDay(today, i - 13));
  const habitMatrix = habits.map((h) => {
    const meta = parseMeta(h).metadata ?? {};
    const logged = h.habitLogs.map((l) => habitDay(l.date));
    const done = new Set(logged);
    const days = lastFourteen.map((date) => ({ date, done: done.has(date) }));
    return {
      id: h.id,
      title: h.title,
      target: meta.target,
      unit: meta.unit,
      streak: currentStreak(logged, today, meta.cadence),
      consistency: Math.round((days.filter((d) => d.done).length / 14) * 100),
      days,
    };
  });

  const finances = parseListMeta(financeRows);
  const amount = (f: any) => Number(f.metadata?.amount) || 0;
  const monthly = (f: any) => amount(f) * (PER_MONTH[f.metadata?.recurring] ?? 1);
  const total = (kind: string) =>
    Math.round(finances.filter((f) => f.metadata?.kind === kind).reduce((s, f) => s + monthly(f), 0));
  const income = total("income");
  const expenses = total("expense");
  const subscriptions = finances.filter((f) => f.metadata?.kind === "expense" && PER_MONTH[f.metadata?.recurring]);

  const created = new Map<string, number>();
  const completed = new Map<string, number>();
  const bump = (m: Map<string, number>, d: Date | null) => {
    if (d) m.set(localDay(d, tz), (m.get(localDay(d, tz)) || 0) + 1);
  };
  for (const it of items) {
    bump(created, it.createdAt);
    bump(completed, it.completedAt);
  }
  const dailyActivity = Array.from({ length: 30 }, (_, i) => {
    const date = shiftDay(today, i - 29);
    return { date, created: created.get(date) || 0, completed: completed.get(date) || 0 };
  });

  const projectHealth = projects.map(({ items: tasks, ...p }) => {
    const done = tasks.filter((t) => t.status === "done").length;
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      icon: p.icon,
      progress: tasks.length ? Math.round((done / tasks.length) * 100) : p.progress,
      done,
      total: tasks.length,
      overdue: tasks.filter((t) => t.dueDate && t.dueDate < now && t.status !== "done").length,
      targetDate: p.targetDate,
    };
  });

  return ok({
    moodTrend,
    patterns,
    habitMatrix,
    finance: {
      income,
      expenses,
      net: income - expenses,
      subscriptions: Math.round(subscriptions.reduce((s, f) => s + monthly(f), 0)),
      savingsGoals: finances
        .filter((f) => f.metadata?.kind === "goal")
        .map((f) => ({ title: f.title, target: amount(f), current: Number(f.metadata?.current) || 0 })),
    },
    dailyActivity,
    projectHealth,
    reviewCount: recentReviews.filter((r) => r.date >= since).length,
  });
});
