import { db } from "@/lib/db";
import { ok, parseListMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { isRecurring, nextOccurrence } from "@/lib/days";

export const dynamic = "force-dynamic";

// POST /api/scheduler — moves recurring finance items to their next date and
// returns snoozed items to the inbox when their time comes. Runs when the app opens. Streaks need no upkeep: they
// are worked out from the habit log.
export const POST = withUser(async (_req, { userId }) => {
  const now = new Date();
  const [finances, snoozed] = await Promise.all([
    db.item.findMany({ where: { userId, type: "finance", status: "active", dueDate: { lt: now } } }),
    db.item.findMany({ where: { userId, status: "snoozed" } }),
  ]);
  const awake = parseListMeta(snoozed).filter((i) => i.metadata?.snoozedUntil && new Date(i.metadata.snoozedUntil) <= now);
  const due = parseListMeta(finances).filter((f) => isRecurring(f.metadata?.recurring));
  await Promise.all([
    ...due.map((f) =>
      db.item.update({ where: { id: f.id }, data: { dueDate: nextOccurrence(f.dueDate, f.metadata.recurring, now) } }),
    ),
    ...awake.map(({ id, metadata: { snoozedUntil: _due, ...metadata } }) =>
      db.item.update({ where: { id }, data: { status: "inbox", metadata: JSON.stringify(metadata) } }),
    ),
  ]);
  return ok({ runAt: now.toISOString(), summary: { financeUpdated: due.length, woken: awake.length } });
});
