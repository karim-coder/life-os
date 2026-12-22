import { db } from "@/lib/db";
import { ok, bad, parseBody, verifyTOTP, readSession, createSession, sessionCookie } from "@/lib/auth-utils";
import { claimOrphans } from "@/lib/ownership";
import { clearAttempts, limitAttempts } from "@/lib/rate-limit";
import { toErrorResponse } from "@/lib/route";
import { passwordFingerprint } from "@/lib/session";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// POST /api/auth/verify — check the TOTP code and complete sign-in
export async function POST(req: NextRequest) {
  try {
    const { token } = await parseBody(req);
    if (typeof token !== "string" || !/^\d{6}$/.test(token)) return bad("Enter the 6-digit code");

    const session = readSession(req);
    const user = session && (await db.user.findUnique({ where: { id: session.userId } }));
    if (!user || passwordFingerprint(user.passwordHash) !== session.pv) return bad("Please sign in again", 401);
    if (!user.totpSecret || !user.totpVerified) return bad("Two-factor authentication is not set up");

    // A 6-digit code is only strong if it can't be guessed repeatedly.
    await limitAttempts(`totp-${user.id}`, 6, 15);
    if (!verifyTOTP(token, user.totpSecret)) return bad("Invalid code. Please try again.", 401);
    await clearAttempts(`totp-${user.id}`);
    await claimOrphans(user.id);

    const res = ok({ authenticated: true, email: user.email });
    res.headers.set("Set-Cookie", sessionCookie(req, createSession(user, true)));
    return res;
  } catch (e) {
    return toErrorResponse(e);
  }
}
