import { db } from "@/lib/db";
import { ok, parseListMeta, parseMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { currentStreak, dayStart, habitDay, localDay, shiftDay, tzOffset } from "@/lib/days";

export const dynamic = "force-dynamic";

// GET /api/stats — dashboard overview, in the user's own calendar days
export const GET = withUser(async (req, { userId }) => {
  const tz = tzOffset(req);
  const today = localDay(Date.now(), tz);
  const startOfToday = dayStart(today, tz);
  const startOfTomorrow = dayStart(shiftDay(today, 1), tz);
  const monday = shiftDay(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const startOfWeek = dayStart(monday, tz);
  const endOfWeek = dayStart(shiftDay(monday, 7), tz);
  const task = { userId, type: "task", status: "active" };

  const [
    inboxCount, tasksToday, tasksOverdue, tasksWeek, activeProjects, habits, reviews,
    itemsByDomain, itemsByType, completedToday, weekFinance, domains,
  ] = await Promise.all([
    db.item.count({ where: { userId, status: "inbox" } }),
    db.item.count({ where: { ...task, dueDate: { gte: startOfToday, lt: startOfTomorrow } } }),
    db.item.count({ where: { ...task, dueDate: { lt: startOfToday } } }),
    db.item.count({ where: { ...task, dueDate: { gte: startOfWeek, lt: endOfWeek } } }),
    db.project.count({ where: { userId, status: "active" } }),
    db.item.findMany({
      where: { userId, type: "habit", status: "active" },
      orderBy: { createdAt: "asc" },
      include: { habitLogs: { orderBy: { date: "desc" }, take: 400, select: { date: true } } },
    }),
    db.review.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 7 }),
    db.item.groupBy({ by: ["domainId"], where: { userId, status: { not: "archived" } }, _count: true }),
    db.item.groupBy({ by: ["type"], where: { userId, status: { not: "archived" } }, _count: true }),
    db.item.count({ where: { userId, status: "done", completedAt: { gte: startOfToday, lt: startOfTomorrow } } }),
    db.item.findMany({
      where: { userId, type: "finance", status: "active", dueDate: { gte: startOfWeek, lt: endOfWeek } },
    }),
    db.domain.findMany(),
  ]);

  const week = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
  const habitStats = habits.map((h) => {
    const meta = parseMeta(h).metadata ?? {};
    const days = h.habitLogs.map((l) => habitDay(l.date));
    const done = new Set(days);
    return {
      id: h.id,
      title: h.title,
      domainId: h.domainId,
      target: meta.target,
      unit: meta.unit,
      cadence: meta.cadence || "daily",
      doneToday: done.has(today),
      doneThisWeek: week.filter((d) => done.has(d)).length,
      week: week.map((day) => ({ day, done: done.has(day) })),
      streak: currentStreak(days, today, meta.cadence),
    };
  });

  const domainMap = new Map(domains.map((d) => [d.id, d]));
  const sum = (kind: string) =>
    parseListMeta(weekFinance).filter((f) => f.metadata?.kind === kind).reduce((s, f) => s + (Number(f.metadata.amount) || 0), 0);

  return ok({
    today,
    inboxCount,
    tasksToday,
    tasksOverdue,
    tasksWeek,
    activeProjects,
    completedToday,
    byDomain: itemsByDomain.map((g) => {
      const d = domainMap.get(g.domainId || "");
      return { domain: d?.key, name: d?.name, color: d?.color, count: g._count };
    }),
    byType: itemsByType.map((g) => ({ type: g.type, count: g._count })),
    habitStats,
    lastReview: reviews[0] || null,
    reviewCount: reviews.length,
    week: { income: sum("income"), expense: sum("expense") },
  });
});
