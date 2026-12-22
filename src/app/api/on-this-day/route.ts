import { db } from "@/lib/db";
import { ok, parseListMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { dayStart, localDay, shiftDay, tzOffset } from "@/lib/days";

export const dynamic = "force-dynamic";

const YEARS = 10;

// GET /api/on-this-day — journals, reviews and finished items from this date in past years
export const GET = withUser(async (req, { userId }) => {
  const tz = tzOffset(req);
  const today = localDay(Date.now(), tz);
  const thisYear = Number(today.slice(0, 4));
  const ranges = Array.from({ length: YEARS }, (_, i) => `${thisYear - 1 - i}${today.slice(4)}`)
    .filter((day) => !isNaN(Date.parse(day))) // 29 February only exists in leap years
    .map((day) => ({ gte: dayStart(day, tz), lt: dayStart(shiftDay(day, 1), tz) }));

  const include = { domain: true, project: { select: { id: true, name: true, color: true } } };
  const [journals, reviews, completed] = await Promise.all([
    db.item.findMany({
      where: {
        userId,
        type: "journal",
        status: { not: "archived" },
        OR: ranges.flatMap((r) => [{ scheduledAt: r }, { scheduledAt: null, createdAt: r }]),
      },
      include,
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    db.review.findMany({ where: { userId, OR: ranges.map((date) => ({ date })) }, orderBy: { date: "desc" }, take: 20 }),
    db.item.findMany({
      where: {
        userId,
        status: "done",
        type: { in: ["milestone", "bookmark", "goal"] },
        OR: ranges.map((completedAt) => ({ completedAt })),
      },
      include,
      take: 20,
    }),
  ]);

  const dates = [
    ...journals.map((j) => j.scheduledAt || j.createdAt),
    ...reviews.map((r) => r.date),
    ...completed.map((c) => c.completedAt!),
  ];
  return ok({
    journals: parseListMeta(journals),
    reviews,
    completed: parseListMeta(completed),
    yearsAgo: dates.length ? Math.min(...dates.map((d) => thisYear - Number(localDay(d, tz).slice(0, 4)))) : 0,
  });
});
