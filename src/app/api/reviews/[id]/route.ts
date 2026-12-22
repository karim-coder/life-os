import { db } from "@/lib/db";
import { ok, notFound, parseBody } from "@/lib/api";
import { withUser } from "@/lib/route";
import { reviewFields } from "@/lib/validate";

export const dynamic = "force-dynamic";

export const PATCH = withUser(async (req, { userId, params }) => {
  const data = reviewFields(await parseBody(req));
  return ok(await db.review.update({ where: { id: params.id, userId }, data }));
});

export const DELETE = withUser(async (_req, { userId, params }) => {
  const { count } = await db.review.deleteMany({ where: { id: params.id, userId } });
  return count ? ok({ deleted: true }) : notFound();
});
