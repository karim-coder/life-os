import { db } from "@/lib/db";
import { ok, bad, parseMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { localDay, tzOffset } from "@/lib/days";

export const dynamic = "force-dynamic";

// GET /api/calendar?from=ISO&to=ISO&layers=type,type
// Puts anything with a date into the user's calendar days.
export const GET = withUser(async (req, { userId }) => {
  const sp = req.nextUrl.searchParams;
  const tz = tzOffset(req);
  const now = new Date();
  const from = sp.get("from") ? new Date(sp.get("from")!) : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = sp.get("to") ? new Date(sp.get("to")!) : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  if (isNaN(+from) || isNaN(+to)) return bad("Invalid date range");

  const range = { gte: from, lte: to };
  const where: any = {
    userId,
    status: { not: "archived" },
    OR: [{ dueDate: range }, { scheduledAt: range }, { startDate: range }],
  };
  const layers = sp.get("layers")?.split(",").filter(Boolean);
  if (layers?.length) {
    if (sp.get("layerMode") === "domain") where.AND = { OR: [{ domainId: { in: layers } }, { domain: { key: { in: layers } } }] };
    else where.type = { in: layers };
  }

  const items = await db.item.findMany({
    where,
    include: { domain: true, project: { select: { id: true, name: true, color: true } } },
    orderBy: [{ dueDate: "asc" }, { scheduledAt: "asc" }],
  });

  const days: Record<string, any[]> = {};
  for (const it of items) {
    const seen = new Set<string>(); // due and scheduled on one day is still one entry
    for (const [field, date] of [["due", it.dueDate], ["scheduled", it.scheduledAt], ["start", it.startDate]] as const) {
      if (!date || date < from || date > to) continue;
      const day = localDay(date, tz);
      if (seen.has(day)) continue;
      seen.add(day);
      (days[day] ||= []).push({ ...parseMeta(it), _dateField: field });
    }
  }
  return ok({ from: from.toISOString(), to: to.toISOString(), days, items: items.map(parseMeta) });
});
