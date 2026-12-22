// Route-handler wrapper. Every data route goes through `withUser`, so there is
// one place that decides who is asking and which rows they may touch.
import { Prisma, type User } from "@prisma/client";
import type { NextRequest } from "next/server";
import { db } from "./db";
import { bad, notFound } from "./api";
import { passwordFingerprint, readSession } from "./session";
import { InputError } from "./validate";

export type RouteContext = { params: Promise<any> };
type UserHandler = (
  req: NextRequest,
  ctx: { user: User; userId: string; params: any },
) => Promise<Response> | Response;

export async function currentUser(req: Request): Promise<User | null> {
  const session = readSession(req);
  if (!session?.twoFactorVerified) return null;
  const user = await db.user.findUnique({ where: { id: session.userId } });
  if (!user || passwordFingerprint(user.passwordHash) !== session.pv) return null;
  return user;
}

export function withUser(handler: UserHandler) {
  return async (req: NextRequest, ctx: RouteContext) => {
    const user = await currentUser(req);
    if (!user) return bad("Unauthorized", 401);
    try {
      return await handler(req, { user, userId: user.id, params: await ctx.params });
    } catch (e) {
      return toErrorResponse(e);
    }
  };
}

export function toErrorResponse(e: unknown) {
  if (e instanceof InputError) return bad(e.message, e.status);
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") return notFound();
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return bad("That already exists", 409);
  if (e instanceof Prisma.PrismaClientValidationError) return bad("Invalid input");
  console.error(e);
  return bad("Something went wrong", 500);
}
