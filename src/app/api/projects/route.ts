import { db } from "@/lib/db";
import { ok, bad, parseBody } from "@/lib/api";
import { withUser } from "@/lib/route";
import { projectFields } from "@/lib/validate";

export const dynamic = "force-dynamic";

// GET /api/projects
export const GET = withUser(async (req, { userId }) => {
  const sp = req.nextUrl.searchParams;
  const status = sp.get("status");
  const domain = sp.get("domain");
  const projects = await db.project.findMany({
    where: {
      userId,
      ...(status ? { status: { in: status.split(",") } } : {}),
      ...(domain ? { domainId: domain } : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      domain: true,
      items: {
        where: { status: { in: ["active", "done", "inbox"] } },
        select: { type: true, status: true, dueDate: true },
      },
    },
  });

  const now = new Date();
  return ok({
    projects: projects.map(({ items, ...p }) => {
      const tasks = items.filter((i) => i.type === "task");
      const taskDone = tasks.filter((t) => t.status === "done").length;
      return {
        ...p,
        // Progress follows the tasks; the stored number is only for projects without any.
        progress: tasks.length ? Math.round((taskDone / tasks.length) * 100) : p.progress,
        itemCount: items.length,
        taskTotal: tasks.length,
        taskDone,
        taskActive: tasks.filter((t) => t.status === "active").length,
        upcomingDue: items.filter((i) => i.dueDate && i.dueDate >= now).length,
      };
    }),
  });
});

// POST /api/projects
export const POST = withUser(async (req, { userId }) => {
  const data = projectFields(await parseBody(req));
  if (!data.name) return bad("name is required");
  return ok(await db.project.create({ data: { ...data, userId } as any, include: { domain: true } }));
});
