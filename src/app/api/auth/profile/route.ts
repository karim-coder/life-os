import { db } from "@/lib/db";
import { ok, bad, parseBody, hashPassword, verifyPassword, createSession, sessionCookie } from "@/lib/auth-utils";
import { denyDemo } from "@/lib/demo";
import { withUser } from "@/lib/route";

export const dynamic = "force-dynamic";

// PATCH /api/auth/profile — { name } or { currentPassword, newPassword }
export const PATCH = withUser(async (req, { user }) => {
  denyDemo(user);
  const { name, currentPassword, newPassword } = await parseBody(req);

  if (newPassword !== undefined) {
    if (typeof newPassword !== "string" || newPassword.length < 8) return bad("Password must be at least 8 characters");
    if (Buffer.byteLength(newPassword) > 72) return bad("Password must be at most 72 characters");
    if (!(await verifyPassword(String(currentPassword || ""), user.passwordHash))) {
      return bad("Your current password is not correct", 401);
    }
    const updated = await db.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(newPassword) },
    });
    // Other devices are signed out; this one gets a fresh session.
    const res = ok({ success: true });
    res.headers.set("Set-Cookie", sessionCookie(req, createSession(updated, true)));
    return res;
  }

  const clean = typeof name === "string" ? name.trim().slice(0, 100) : "";
  await db.user.update({ where: { id: user.id }, data: { name: clean || null } });
  return ok({ success: true, name: clean || null });
});

// DELETE /api/auth/profile — { password }: remove the account and everything in it
export const DELETE = withUser(async (req, { user }) => {
  denyDemo(user);
  const { password } = await parseBody(req);
  if (!(await verifyPassword(String(password || ""), user.passwordHash))) return bad("That password is not correct", 401);
  await db.$transaction([
    db.setting.deleteMany({ where: { id: `prefs-${user.id}` } }),
    db.user.delete({ where: { id: user.id } }), // owned rows cascade
  ]);
  const res = ok({ deleted: true });
  res.headers.set("Set-Cookie", sessionCookie(req, "", 0));
  return res;
});
