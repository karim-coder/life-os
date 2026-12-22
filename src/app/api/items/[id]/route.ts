import { db } from "@/lib/db";
import { ok, notFound, parseBody, parseMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { itemFields, tagNames } from "@/lib/validate";
import { assertProject, setItemTags } from "@/lib/ownership";
import { isRecurring, nextOccurrence } from "@/lib/days";

export const dynamic = "force-dynamic";

const linked = { include: { domain: true, project: { select: { id: true, name: true, color: true } } } };

// GET /api/items/[id]
export const GET = withUser(async (_req, { userId, params }) => {
  const item = await db.item.findFirst({
    where: { id: params.id, userId },
    include: {
      tags: { include: { tag: true } },
      domain: true,
      project: true,
      linksFrom: { include: { to: linked } },
      linksTo: { include: { from: linked } },
      habitLogs: { orderBy: { date: "desc" }, take: 400 },
    },
  });
  return item ? ok(parseMeta(item)) : notFound();
});

// PATCH /api/items/[id]
export const PATCH = withUser(async (req, { userId, params }) => {
  const { id } = params;
  const body = await parseBody(req);
  const data = itemFields(body);
  await assertProject(userId, data.projectId);

  const before = await db.item.findFirst({ where: { id, userId } });
  if (!before) return notFound();

  if (data.status === "done" && before.status !== "done") data.completedAt ??= new Date();
  if (data.status && data.status !== "done") data.completedAt = null;

  // Completing a repeating task schedules the next one; reopening takes it back.
  const type = data.type ?? before.type;
  const meta = parseMeta({ metadata: data.metadata ?? before.metadata }).metadata ?? {};
  let next: { id: string; dueDate: Date | null } | null = null;
  if (type === "task" && data.status === "done" && before.status !== "done" && isRecurring(meta.recurring)) {
    const due = data.dueDate ?? before.dueDate ?? new Date();
    const { nextId: _previous, ...carried } = meta;
    const tags = await db.tagOnItem.findMany({ where: { itemId: id } });
    next = await db.item.create({
      data: {
        userId,
        type,
        title: data.title ?? before.title,
        content: data.content === undefined ? before.content : data.content,
        priority: data.priority ?? before.priority,
        energy: data.energy ?? before.energy,
        domainId: data.domainId === undefined ? before.domainId : data.domainId,
        projectId: data.projectId === undefined ? before.projectId : data.projectId,
        dueDate: nextOccurrence(due, meta.recurring),
        metadata: JSON.stringify(carried),
        tags: { create: tags.map((t) => ({ tagId: t.tagId })) },
      },
      select: { id: true, dueDate: true },
    });
    data.metadata = JSON.stringify({ ...meta, nextId: next.id });
  } else if (before.status === "done" && data.status === "active" && meta.nextId) {
    await db.item.deleteMany({ where: { id: meta.nextId, userId, status: "active" } });
    const { nextId: _undone, ...rest } = meta;
    data.metadata = JSON.stringify(rest);
  }

  await db.item.update({ where: { id }, data });
  if (body.tagNames) await setItemTags(userId, id, tagNames(body.tagNames));

  const item = await db.item.findUnique({
    where: { id },
    include: {
      tags: { include: { tag: true } },
      domain: true,
      project: { select: { id: true, name: true, color: true } },
    },
  });
  return ok({ ...parseMeta(item), next });
});

// DELETE /api/items/[id]
export const DELETE = withUser(async (_req, { userId, params }) => {
  const { count } = await db.item.deleteMany({ where: { id: params.id, userId } });
  return count ? ok({ deleted: true }) : notFound();
});
