import { db } from "@/lib/db";
import { ok, bad, parseBody } from "@/lib/api";
import { withUser } from "@/lib/route";
import { reviewFields } from "@/lib/validate";

export const dynamic = "force-dynamic";

function parsePriorities(value: string | null) {
  try {
    return value ? JSON.parse(value) : null;
  } catch {
    return [];
  }
}

// GET /api/reviews?type=daily|weekly
export const GET = withUser(async (req, { userId }) => {
  const type = req.nextUrl.searchParams.get("type");
  const reviews = await db.review.findMany({
    where: { userId, ...(type ? { type } : {}) },
    orderBy: { date: "desc" },
    take: 50,
  });
  return ok({ reviews: reviews.map((r) => ({ ...r, priorities: parsePriorities(r.priorities) })) });
});

// POST /api/reviews
export const POST = withUser(async (req, { userId }) => {
  const data = reviewFields(await parseBody(req));
  if (!data.type) return bad("type is required");
  return ok(await db.review.create({ data: { date: new Date(), ...data, userId } as any }));
});
