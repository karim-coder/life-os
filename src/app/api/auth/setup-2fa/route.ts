import { db } from "@/lib/db";
import { ok, bad, parseBody, generateTOTPSecret, generateOTPAuthURL, verifyTOTP } from "@/lib/auth-utils";
import { denyDemo } from "@/lib/demo";
import { withUser } from "@/lib/route";

export const dynamic = "force-dynamic";

// POST /api/auth/setup-2fa — create a secret, then { action: "confirm", token }
export const POST = withUser(async (req, { user }) => {
  denyDemo(user);
  const { action, token } = await parseBody(req);
  if (user.totpVerified) return bad("Two-factor authentication is already on", 409);

  if (action === "confirm") {
    if (!user.totpSecret) return bad("Generate a new QR code first");
    if (!verifyTOTP(String(token || ""), user.totpSecret)) return bad("Invalid code. Please try again.", 401);
    await db.user.update({ where: { id: user.id }, data: { totpVerified: true } });
    return ok({ success: true });
  }

  const secret = generateTOTPSecret();
  await db.user.update({ where: { id: user.id }, data: { totpSecret: secret, totpVerified: false } });
  return ok({
    otpauthUrl: generateOTPAuthURL(user.email, secret),
    manualEntry: secret.match(/.{1,4}/g)?.join(" "),
  });
});
