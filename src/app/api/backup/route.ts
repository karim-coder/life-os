import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { ok, bad, parseBody } from "@/lib/api";
import { withUser } from "@/lib/route";
import { denyDemo } from "@/lib/demo";
import { ensureDomains } from "@/lib/ownership";
import { InputError, itemFields, projectFields, reviewFields } from "@/lib/validate";
import { habitDay } from "@/lib/days";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// GET /api/backup — everything the user owns, as JSON
export const GET = withUser(async (_req, { userId }) => {
  const mine = { where: { userId } };
  const [domains, projects, items, links, tags, reviews, habitLogs] = await Promise.all([
    db.domain.findMany(),
    db.project.findMany(mine),
    db.item.findMany({ ...mine, include: { tags: { select: { tagId: true } } } }),
    db.link.findMany({ where: { from: { userId }, to: { userId } } }),
    db.tag.findMany(mine),
    db.review.findMany(mine),
    db.habitLog.findMany({ where: { item: { userId } } }),
  ]);
  return ok({ version: 2, exportedAt: new Date().toISOString(), domains, projects, items, links, tags, reviews, habitLogs });
});

const rows = (body: any, key: string): any[] => {
  if (body[key] == null) return [];
  if (!Array.isArray(body[key]) || body[key].length > 100_000) throw new InputError(`"${key}" is not valid in this backup`);
  return body[key];
};
const when = (v: any) => (v && !isNaN(Date.parse(v)) ? new Date(v) : undefined);

// POST /api/backup — replace the user's data with a backup (v1 or v2).
// The whole file is checked before anything is deleted, and the swap is one
// transaction: a bad file or a failure halfway leaves the current data as it was.
export const POST = withUser(async (req, { user, userId }) => {
  denyDemo(user);
  const body = await parseBody(req);
  if (![1, 2].includes(body?.version) || !Array.isArray(body.items)) return bad("This is not a Life OS backup file");

  // Rows get new ids, so a file can never collide with or touch someone else's.
  const domainByKey = new Map((await ensureDomains()).map((d) => [d.key, d.id]));
  const domainKey = new Map(rows(body, "domains").map((d) => [d.id, d.key]));
  const domainId = (old: any) => domainByKey.get(domainKey.get(old)) ?? null;
  const remap = (list: any[]) => new Map<string, string>(list.map((r) => [r.id, randomUUID()]));
  const projectIds = remap(rows(body, "projects"));
  const itemIds = remap(rows(body, "items"));

  const projects = rows(body, "projects").map((p) => ({
    ...projectFields({ ...p, color: p.color ?? "#7d8580" }),
    id: projectIds.get(p.id)!, userId, domainId: domainId(p.domainId),
    completedAt: when(p.completedAt), createdAt: when(p.createdAt), updatedAt: when(p.updatedAt),
  })) as any[];

  const parseMetadata = (m: any) => {
    try {
      return typeof m === "string" ? JSON.parse(m) : m;
    } catch {
      return null;
    }
  };
  const items = rows(body, "items").map((i) => ({
    ...itemFields({ ...i, metadata: parseMetadata(i.metadata) }),
    id: itemIds.get(i.id)!, userId, domainId: domainId(i.domainId), projectId: projectIds.get(i.projectId) ?? null,
    createdAt: when(i.createdAt), updatedAt: when(i.updatedAt),
  })) as any[];
  if (items.some((i) => !i.title || !i.type) || projects.some((p) => !p.name)) return bad("The backup has incomplete rows");

  const tagIdByName = new Map<string, string>();
  const tagIds = new Map<string, string>();
  const tags: any[] = [];
  for (const t of [...rows(body, "tags"), ...rows(body, "items").flatMap((i) => (i.tags || []).map((x: any) => x.tag).filter(Boolean))]) {
    if (typeof t.name !== "string") continue;
    if (!tagIdByName.has(t.name)) {
      tagIdByName.set(t.name, randomUUID());
      tags.push({ id: tagIdByName.get(t.name), userId, name: t.name.slice(0, 50), color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : "#7d8580" });
    }
    tagIds.set(t.id, tagIdByName.get(t.name)!);
  }
  const tagOnItem = rows(body, "items").flatMap((i) =>
    (i.tags || []).map((t: any) => ({ itemId: itemIds.get(i.id)!, tagId: tagIds.get(t.tagId)! })).filter((t: any) => t.tagId),
  );
  const links = rows(body, "links")
    .map((l) => ({ fromId: itemIds.get(l.fromId)!, toId: itemIds.get(l.toId)!, type: String(l.type || "related"), note: l.note ? String(l.note) : null }))
    .filter((l) => l.fromId && l.toId);
  const reviews = rows(body, "reviews").map((r) => ({ date: new Date(), type: "daily", ...reviewFields(r), userId, createdAt: when(r.createdAt) })) as any[];
  const habitLogs = rows(body, "habitLogs")
    .filter((h) => itemIds.has(h.itemId) && when(h.date))
    .map((h) => ({ itemId: itemIds.get(h.itemId)!, date: new Date(`${habitDay(h.date)}T00:00:00Z`), value: Number.isInteger(h.value) ? h.value : 1, note: h.note ? String(h.note) : null }));

  await db.$transaction(
    [
      db.item.deleteMany({ where: { userId } }),
      db.review.deleteMany({ where: { userId } }),
      db.project.deleteMany({ where: { userId } }),
      db.tag.deleteMany({ where: { userId } }),
      db.tag.createMany({ data: tags }),
      db.project.createMany({ data: projects }),
      db.item.createMany({ data: items }),
      db.tagOnItem.createMany({ data: tagOnItem, skipDuplicates: true }),
      db.link.createMany({ data: links, skipDuplicates: true }),
      db.review.createMany({ data: reviews }),
      db.habitLog.createMany({ data: habitLogs, skipDuplicates: true }),
    ],
  );
  return ok({ success: true, items: items.length, projects: projects.length, reviews: reviews.length });
});
