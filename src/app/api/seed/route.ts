import { db } from "@/lib/db";
import { ok, bad } from "@/lib/api";
import { withUser } from "@/lib/route";
import { wipeUserData } from "@/lib/ownership";
import { seedSampleData } from "@/lib/sample-data";
import { denyDemo } from "@/lib/demo";

export const dynamic = "force-dynamic";

// POST /api/seed — fill the signed-in user's empty account with sample data
export const POST = withUser(async (_req, { userId }) => {
  if (await db.item.count({ where: { userId } })) return bad("Your account already has items in it.", 409);
  await seedSampleData(userId);
  return ok({ success: true });
});

// DELETE /api/seed — erase the signed-in user's data, keeping the account
export const DELETE = withUser(async (_req, { user }) => {
  denyDemo(user);
  await wipeUserData(user.id);
  return ok({ success: true });
});
