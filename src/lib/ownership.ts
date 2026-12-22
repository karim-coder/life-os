import { db } from "./db";
import { DOMAINS } from "./constants";
import { InputError } from "./validate";

/** Throws unless the referenced project belongs to the user. */
export async function assertProject(userId: string, projectId?: string | null) {
  if (!projectId) return;
  if (!(await db.project.count({ where: { id: projectId, userId } }))) throw new InputError("Project not found", 404);
}

/** Throws unless every referenced item belongs to the user. */
export async function assertItems(userId: string, ...ids: string[]) {
  const unique = [...new Set(ids)];
  if ((await db.item.count({ where: { id: { in: unique }, userId } })) !== unique.length) {
    throw new InputError("Item not found", 404);
  }
}

/** Replace an item's tags. Tag names are unique per user. */
export async function setItemTags(userId: string, itemId: string, names: string[]) {
  const existing = await db.tag.findMany({ where: { userId, name: { in: names } } });
  const known = new Set(existing.map((t) => t.name));
  const created = await Promise.all(
    names.filter((n) => !known.has(n)).map((name) => db.tag.create({ data: { userId, name } })),
  );
  await db.$transaction([
    db.tagOnItem.deleteMany({ where: { itemId } }),
    db.tagOnItem.createMany({ data: [...existing, ...created].map((t) => ({ itemId, tagId: t.id })) }),
  ]);
}

/** The eight life domains are shared reference data; create them on first use. */
export async function ensureDomains() {
  const found = await db.domain.findMany({ orderBy: { order: "asc" } });
  if (found.length >= DOMAINS.length) return found;
  await db.domain.createMany({
    data: DOMAINS.map(({ key, name, description, icon, color, order }) => ({ key, name, description, icon, color, order })),
    skipDuplicates: true,
  });
  return db.domain.findMany({ orderBy: { order: "asc" } });
}

/** Delete everything a user owns, keeping the account itself. */
export function wipeUserData(userId: string) {
  // Links, tag joins, habit logs, reminders and review joins cascade.
  return db.$transaction([
    db.item.deleteMany({ where: { userId } }),
    db.review.deleteMany({ where: { userId } }),
    db.project.deleteMany({ where: { userId } }),
    db.tag.deleteMany({ where: { userId } }),
  ]);
}

/**
 * Rows created before v2 have no owner. When an instance has exactly one real
 * account they can only be theirs, so hand them over at sign-in. With several
 * accounts it is ambiguous; use scripts/claim-data.ts instead.
 */
export async function claimOrphans(userId: string, force = false) {
  if (!force && (await db.user.count({ where: { email: { not: "demo@gmail.com" } } })) !== 1) return 0;
  const where = { userId: null };
  const results = await db.$transaction([
    db.item.updateMany({ where, data: { userId } }),
    db.project.updateMany({ where, data: { userId } }),
    db.review.updateMany({ where, data: { userId } }),
    db.tag.updateMany({ where, data: { userId } }),
  ]);
  return results.reduce((n, r) => n + r.count, 0);
}
