import { db } from "@/lib/db";
import { ok, bad, parseBody, verifyPassword } from "@/lib/auth-utils";
import { denyDemo } from "@/lib/demo";
import { withUser } from "@/lib/route";

export const dynamic = "force-dynamic";

// POST /api/auth/disable-2fa — { password }
export const POST = withUser(async (req, { user }) => {
  denyDemo(user);
  const { password } = await parseBody(req);
  if (!(await verifyPassword(String(password || ""), user.passwordHash))) return bad("That password is not correct", 401);
  await db.user.update({ where: { id: user.id }, data: { totpSecret: null, totpVerified: false } });
  return ok({ success: true });
});
