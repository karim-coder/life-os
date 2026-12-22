import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { withUser } from "@/lib/route";

export const dynamic = "force-dynamic";

// GET /api/tags
export const GET = withUser(async (_req, { userId }) => {
  const tags = await db.tag.findMany({
    where: { userId, items: { some: {} } },
    orderBy: { name: "asc" },
    include: { _count: { select: { items: true } } },
  });
  return ok({ tags });
});
