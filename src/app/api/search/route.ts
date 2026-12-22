import { db } from "@/lib/db";
import { ok, parseListMeta } from "@/lib/api";
import { withUser } from "@/lib/route";

export const dynamic = "force-dynamic";

// GET /api/search?q=… — items, projects and tags
export const GET = withUser(async (req, { userId }) => {
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 200);
  if (!q) return ok({ items: [], projects: [], tags: [] });
  const match = { contains: q, mode: "insensitive" as const };

  const [items, projects, tags] = await Promise.all([
    db.item.findMany({
      where: { userId, OR: [{ title: match }, { content: match }, { tags: { some: { tag: { name: match } } } }] },
      take: 20,
      include: { domain: true, project: { select: { id: true, name: true, color: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    db.project.findMany({ where: { userId, OR: [{ name: match }, { description: match }] }, take: 10 }),
    db.tag.findMany({ where: { userId, name: match }, take: 10, include: { _count: { select: { items: true } } } }),
  ]);
  return ok({ items: parseListMeta(items), projects, tags });
});
