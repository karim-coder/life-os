import { db } from "@/lib/db";
import { ok, bad, parseBody, parseListMeta, parseMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { itemFields, tagNames } from "@/lib/validate";
import { assertProject, setItemTags } from "@/lib/ownership";

export const dynamic = "force-dynamic";

const SORTABLE = ["createdAt", "updatedAt", "dueDate", "scheduledAt", "title", "priority", "completedAt"];
const include = {
  tags: { include: { tag: true } },
  domain: true,
  project: { select: { id: true, name: true, color: true } },
};
const list = (v: string) => (v.includes(",") ? { in: v.split(",") } : v);

// GET /api/items — list with rich filtering
export const GET = withUser(async (req, { userId }) => {
  const sp = req.nextUrl.searchParams;
  const where: any = { userId, AND: [] as any[] };

  const type = sp.get("type");
  if (type) where.type = list(type);
  const status = sp.get("status");
  if (status) where.status = list(status);
  const project = sp.get("project");
  if (project) where.projectId = project;
  const domain = sp.get("domain");
  if (domain) where.AND.push({ OR: [{ domainId: domain }, { domain: { key: domain } }] });
  const tag = sp.get("tag");
  if (tag) where.tags = { some: { tag: { name: tag } } };

  const q = sp.get("q")?.trim();
  if (q) {
    const match = { contains: q, mode: "insensitive" };
    where.AND.push({ OR: [{ title: match }, { content: match }, { tags: { some: { tag: { name: match } } } }] });
  }
  if (sp.get("hasDate") === "true") {
    where.AND.push({ OR: [{ dueDate: { not: null } }, { scheduledAt: { not: null } }, { startDate: { not: null } }] });
  }

  const orderBy = SORTABLE.includes(sp.get("orderBy") || "") ? sp.get("orderBy")! : "createdAt";
  const order = sp.get("order") === "asc" ? "asc" : "desc";
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 200, 1), 500);

  const items = await db.item.findMany({ where, orderBy: { [orderBy]: order }, take: limit, include });
  return ok({ items: parseListMeta(items) });
});

// POST /api/items — create
export const POST = withUser(async (req, { userId }) => {
  const body = await parseBody(req);
  const data = itemFields(body);
  if (!data.title) return bad("title is required");
  if (!data.type) return bad("type is required");
  await assertProject(userId, data.projectId);
  if (data.status === "done" && !data.completedAt) data.completedAt = new Date();

  const { id } = await db.item.create({ data: { ...data, userId } as any });
  if (body.tagNames) await setItemTags(userId, id, tagNames(body.tagNames));
  return ok(parseMeta(await db.item.findUnique({ where: { id }, include })));
});
