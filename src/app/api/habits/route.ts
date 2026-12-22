import { db } from "@/lib/db";
import { ok, parseMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { bestStreak, currentStreak, dayStart, habitDay, localDay, shiftDay, tzOffset } from "@/lib/days";

export const dynamic = "force-dynamic";

// GET /api/habits — every active habit with a year of logged days
export const GET = withUser(async (req, { userId }) => {
  const today = localDay(Date.now(), tzOffset(req));
  const from = shiftDay(today, -370);
  const habits = await db.item.findMany({
    where: { userId, type: "habit", status: "active" },
    orderBy: { createdAt: "asc" },
    include: {
      domain: true,
      habitLogs: { where: { date: { gte: dayStart(from) } }, select: { date: true } },
    },
  });
  return ok({
    today,
    habits: habits.map(({ habitLogs, ...h }) => {
      const item = parseMeta(h);
      const days = [...new Set(habitLogs.map((l) => habitDay(l.date)))].sort();
      const cadence = item.metadata?.cadence;
      return { ...item, days, streak: currentStreak(days, today, cadence), best: bestStreak(days, cadence) };
    }),
  });
});
