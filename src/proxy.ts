import { NextResponse, type NextRequest } from "next/server";
import { readSession } from "@/lib/session";

// First gate for the app and its API. It checks the cookie's signature and
// expiry; route handlers then load the user (see lib/route.ts).
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/auth/")) return NextResponse.next();
  if (readSession(req)?.twoFactorVerified) return NextResponse.next();

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const login = new URL("/login", req.url);
  if (pathname !== "/app") login.searchParams.set("next", pathname);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/app", "/app/:path*", "/api/:path*"] };
