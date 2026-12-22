import { db } from "@/lib/db";
import { ok, bad, parseBody, hashPassword, createSession, sessionCookie } from "@/lib/auth-utils";
import { DEMO_EMAIL, demoEnabled } from "@/lib/demo";
import { ensureDomains } from "@/lib/ownership";
import { toErrorResponse } from "@/lib/route";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// POST /api/auth/register
export async function POST(req: NextRequest) {
  try {
    if (process.env.DISABLE_REGISTRATION === "true") return bad("Registration is closed on this server", 403);

    const { email: rawEmail, password, name } = await parseBody(req);
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return bad("Enter a valid email address");
    if (typeof password !== "string" || password.length < 8) return bad("Password must be at least 8 characters");
    if (Buffer.byteLength(password) > 72) return bad("Password must be at most 72 characters");

    const taken = (demoEnabled() && email === DEMO_EMAIL) || (await db.user.findUnique({ where: { email } }));
    if (taken) return bad("An account with this email already exists", 409);

    const user = await db.user.create({
      data: {
        email,
        name: typeof name === "string" ? name.trim().slice(0, 100) || null : null,
        passwordHash: await hashPassword(password),
      },
    });
    await ensureDomains();

    const res = ok({ authenticated: true, email: user.email, name: user.name });
    res.headers.set("Set-Cookie", sessionCookie(req, createSession(user, true)));
    return res;
  } catch (e) {
    return toErrorResponse(e);
  }
}
