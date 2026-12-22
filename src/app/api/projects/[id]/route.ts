import { db } from "@/lib/db";
import { ok, notFound, parseBody, parseListMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { projectFields } from "@/lib/validate";

export const dynamic = "force-dynamic";

// GET /api/projects/[id] — unified dashboard
export const GET = withUser(async (_req, { userId, params }) => {
  const project = await db.project.findFirst({ where: { id: params.id, userId }, include: { domain: true } });
  if (!project) return notFound();

  const items = parseListMeta(
    await db.item.findMany({
      where: { projectId: params.id, userId, status: { not: "archived" } },
      include: { tags: { include: { tag: true } }, domain: true },
    }),
  );
  const byType: Record<string, any[]> = {};
  for (const it of items) (byType[it.type] ||= []).push(it);

  const tasks = byType.task || [];
  const tasksDone = tasks.filter((t) => t.status === "done").length;
  const sum = (kind: string) =>
    (byType.finance || []).filter((f) => f.metadata?.kind === kind).reduce((s, f) => s + (Number(f.metadata?.amount) || 0), 0);
  const income = sum("income");
  const expense = sum("expense");

  return ok({
    project: { ...project, progress: tasks.length ? Math.round((tasksDone / tasks.length) * 100) : project.progress },
    items,
    byType,
    stats: {
      total: items.length,
      tasksDone,
      tasksActive: tasks.filter((t) => t.status === "active").length,
      income,
      expense,
      net: income - expense,
    },
  });
});

export const PATCH = withUser(async (req, { userId, params }) => {
  const data = projectFields(await parseBody(req));
  return ok(await db.project.update({ where: { id: params.id, userId }, data, include: { domain: true } }));
});

// Items survive: their projectId is set to null by the relation.
export const DELETE = withUser(async (_req, { userId, params }) => {
  const { count } = await db.project.deleteMany({ where: { id: params.id, userId } });
  return count ? ok({ deleted: true }) : notFound();
});
