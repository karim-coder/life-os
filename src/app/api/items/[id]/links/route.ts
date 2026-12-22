import { db } from "@/lib/db";
import { ok, bad, parseBody } from "@/lib/api";
import { withUser } from "@/lib/route";
import { assertItems } from "@/lib/ownership";

export const dynamic = "force-dynamic";

const TYPES = ["related", "blocks", "parent", "subtask", "references", "depends-on"];
const linked = { include: { domain: true, project: { select: { id: true, name: true, color: true } } } };

// GET /api/items/[id]/links — related items in both directions
export const GET = withUser(async (_req, { userId, params }) => {
  await assertItems(userId, params.id);
  const [outgoing, incoming] = await Promise.all([
    db.link.findMany({ where: { fromId: params.id }, include: { to: linked } }),
    db.link.findMany({ where: { toId: params.id }, include: { from: linked } }),
  ]);
  return ok({ outgoing, incoming });
});

// POST /api/items/[id]/links — link this item to another
export const POST = withUser(async (req, { userId, params }) => {
  const { toId, type = "related", note } = await parseBody(req);
  if (typeof toId !== "string") return bad("toId is required");
  if (toId === params.id) return bad("An item cannot link to itself");
  if (!TYPES.includes(type)) return bad("Unknown link type");
  await assertItems(userId, params.id, toId);

  const fromId = params.id;
  const link = await db.link.upsert({
    where: { fromId_toId_type: { fromId, toId, type } },
    update: { note },
    create: { fromId, toId, type, note },
  });
  return ok(link);
});

// DELETE /api/items/[id]/links?toId=…
export const DELETE = withUser(async (req, { userId, params }) => {
  const toId = req.nextUrl.searchParams.get("toId");
  const type = req.nextUrl.searchParams.get("type") || "related";
  if (!toId) return bad("toId is required");
  await assertItems(userId, params.id);
  await db.link.deleteMany({ where: { fromId: params.id, toId, type } });
  return ok({ deleted: true });
});
