import { db } from "@/lib/db";
import { ok, bad, parseBody, verifyPassword, createSession, sessionCookie } from "@/lib/auth-utils";
import { claimOrphans } from "@/lib/ownership";
import { DEMO_EMAIL, demoEnabled, prepareDemoUser } from "@/lib/demo";
import { limitAttempts, clearAttempts } from "@/lib/rate-limit";
import { toErrorResponse } from "@/lib/route";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// Compared against when the account does not exist, so both cases take as long.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7ZQ2nq2xw0sJ3bBqXl9qg7YQeW1x7lK";

// POST /api/auth/login — { email, password } or { demo: true }
export async function POST(req: NextRequest) {
  try {
    const body = await parseBody(req);

    if (body.demo === true) {
      if (!demoEnabled()) return bad("The demo is turned off on this server", 404);
      const user = await prepareDemoUser();
      const res = ok({ authenticated: true, email: user.email, name: user.name });
      res.headers.set("Set-Cookie", sessionCookie(req, createSession(user, true)));
      return res;
    }

    const { password } = body;
    if (typeof body.email !== "string" || typeof password !== "string" || !body.email || !password) {
      return bad("Email and password are required");
    }
    const email = body.email.trim().toLowerCase();
    const shared = demoEnabled() && email === DEMO_EMAIL;
    if (!shared) await limitAttempts(`login-${email}`, 10, 15);

    const user = shared ? await prepareDemoUser() : await db.user.findUnique({ where: { email } });
    const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) return bad("Invalid email or password", 401);
    await clearAttempts(`login-${email}`);

    if (user.totpVerified && user.totpSecret && !shared) {
      const res = ok({ requiresVerification: true, email: user.email });
      res.headers.set("Set-Cookie", sessionCookie(req, createSession(user, false, 600), 600));
      return res;
    }

    if (!shared) await claimOrphans(user.id);
    const res = ok({ authenticated: true, email: user.email, name: user.name });
    res.headers.set("Set-Cookie", sessionCookie(req, createSession(user, true)));
    return res;
  } catch (e) {
    return toErrorResponse(e);
  }
}
