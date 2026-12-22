import { ok, sessionCookie } from "@/lib/auth-utils";

export const dynamic = "force-dynamic";

// POST /api/auth/logout
export async function POST(req: Request) {
  const res = ok({ loggedOut: true });
  res.headers.set("Set-Cookie", sessionCookie(req, "", 0));
  return res;
}
