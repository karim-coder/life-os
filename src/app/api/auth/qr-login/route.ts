import crypto from "crypto";
import { db } from "@/lib/db";
import { ok, bad, parseBody, createSession, sessionCookie } from "@/lib/auth-utils";
import { denyDemo } from "@/lib/demo";
import { currentUser, toErrorResponse } from "@/lib/route";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// Sign in on a second device by scanning a code shown on a signed-in one.
// Tokens live in the database (hashed), so this also works on serverless hosts.
const LIFETIME = 5 * 60 * 1000;
const key = (token: unknown) => `qr-${crypto.createHash("sha256").update(String(token)).digest("hex")}`;

interface Entry { userId: string; createdAt: number; used: boolean }

async function find(token: unknown): Promise<Entry | null> {
  const row = await db.setting.findUnique({ where: { id: key(token) } });
  const entry = row ? (JSON.parse(row.value) as Entry) : null;
  return entry && Date.now() - entry.createdAt < LIFETIME ? entry : null;
}

// POST {}                             → signed-in device asks for a code
// POST { action: "confirm", token }   → the scanning device signs in with it
export async function POST(req: NextRequest) {
  try {
    const { action, token } = await parseBody(req);

    if (action === "confirm") {
      const entry = await find(token);
      if (!entry || entry.used) return bad("This code has expired. Generate a new one in Settings.", 410);
      const user = await db.user.findUnique({ where: { id: entry.userId } });
      if (!user) return bad("Account not found", 404);
      // Matching on the unused value makes the code single-use, even if raced.
      const { count } = await db.setting.updateMany({
        where: { id: key(token), value: JSON.stringify(entry) },
        data: { value: JSON.stringify({ ...entry, used: true }) },
      });
      if (!count) return bad("This code was already used.", 410);
      const res = ok({ authenticated: true, email: user.email });
      res.headers.set("Set-Cookie", sessionCookie(req, createSession(user, true)));
      return res;
    }

    const user = await currentUser(req);
    if (!user) return bad("Unauthorized", 401);
    denyDemo(user);
    const fresh = crypto.randomBytes(32).toString("hex");
    const entry: Entry = { userId: user.id, createdAt: Date.now(), used: false };
    await db.setting.create({ data: { id: key(fresh), value: JSON.stringify(entry) } });
    return ok({ token: fresh, qrUrl: `${req.nextUrl.origin}/login?qr=${fresh}` });
  } catch (e) {
    return toErrorResponse(e);
  }
}

// GET ?token=… — the device showing the code checks whether it was scanned
export async function GET(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return bad("Unauthorized", 401);
  const token = req.nextUrl.searchParams.get("token");
  const entry = await find(token);
  if (!entry || entry.userId !== user.id) return ok({ expired: true });
  if (entry.used) await db.setting.deleteMany({ where: { id: key(token) } });
  return ok({ confirmed: entry.used });
}
