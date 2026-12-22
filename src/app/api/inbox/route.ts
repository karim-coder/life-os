import { db } from "@/lib/db";
import { ok, bad, parseBody, parseListMeta, parseMeta } from "@/lib/api";
import { withUser } from "@/lib/route";
import { itemFields, tagNames } from "@/lib/validate";
import { assertProject, setItemTags } from "@/lib/ownership";

export const dynamic = "force-dynamic";

const include = {
  tags: { include: { tag: true } },
  domain: true,
  project: { select: { id: true, name: true, color: true } },
};

// GET /api/inbox
export const GET = withUser(async (_req, { userId }) => {
  const items = await db.item.findMany({ where: { userId, status: "inbox" }, orderBy: { createdAt: "desc" }, include });
  return ok({ items: parseListMeta(items) });
});

// POST /api/inbox — quick capture; only a title is required
export const POST = withUser(async (req, { userId }) => {
  const body = await parseBody(req);
  const data = itemFields({ type: "note", ...body, title: body.title ?? body.text ?? "", status: "inbox" });
  if (!data.title) return bad("title required");
  await assertProject(userId, data.projectId);
  const { id } = await db.item.create({ data: { ...data, userId } as any });
  if (body.tagNames) await setItemTags(userId, id, tagNames(body.tagNames));
  return ok(parseMeta(await db.item.findUnique({ where: { id }, include })));
});
