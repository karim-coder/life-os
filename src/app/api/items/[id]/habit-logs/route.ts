import { db } from "@/lib/db";
import { ok, bad, parseBody } from "@/lib/api";
import { withUser } from "@/lib/route";
import { assertItems } from "@/lib/ownership";
import { DAY, habitDay, isDay, localDay, tzOffset } from "@/lib/days";

export const dynamic = "force-dynamic";

// GET /api/items/[id]/habit-logs
export const GET = withUser(async (_req, { userId, params }) => {
  await assertItems(userId, params.id);
  const logs = await db.habitLog.findMany({ where: { itemId: params.id }, orderBy: { date: "desc" } });
  return ok({ logs: logs.map((l) => ({ ...l, day: habitDay(l.date) })) });
});

// POST /api/items/[id]/habit-logs — { date?, value?, done? }
// Toggles the day by default. Pass `done` to set it, which is safe to repeat.
export const POST = withUser(async (req, { userId, params }) => {
  const itemId = params.id;
  const body = await parseBody(req);
  const today = localDay(Date.now(), tzOffset(req));
  const day = body.date ? String(body.date).slice(0, 10) : today;
  if (!isDay(day)) return bad("Invalid date");
  if (day > today) return bad("You can't log a habit in the future");
  await assertItems(userId, itemId);

  const date = new Date(`${day}T00:00:00Z`);
  const nearby = await db.habitLog.findMany({
    where: { itemId, date: { gte: new Date(+date - DAY), lte: new Date(+date + DAY) } },
  });
  const existing = nearby.filter((l) => habitDay(l.date) === day).map((l) => l.id);
  const done = typeof body.done === "boolean" ? body.done : existing.length === 0;

  if (!done) await db.habitLog.deleteMany({ where: { id: { in: existing } } });
  else if (!existing.length) {
    const value = Number.isInteger(body.value) ? body.value : 1;
    await db.habitLog.createMany({ data: [{ itemId, date, value }], skipDuplicates: true });
  }
  return ok({ logged: done, day });
});
