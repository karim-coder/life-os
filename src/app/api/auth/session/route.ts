import { ok } from "@/lib/auth-utils";
import { demoEnabled, isDemo } from "@/lib/demo";
import { currentUser } from "@/lib/route";

export const dynamic = "force-dynamic";

// GET /api/auth/session — only reports fully signed-in users
export async function GET(req: Request) {
  const user = await currentUser(req);
  const server = { demo: demoEnabled(), registration: process.env.DISABLE_REGISTRATION !== "true" };
  if (!user) return ok({ authenticated: false, server });
  return ok({
    authenticated: true,
    email: user.email,
    name: user.name,
    isDemo: isDemo(user),
    twoFactor: user.totpVerified && !!user.totpSecret,
    server,
  });
}
