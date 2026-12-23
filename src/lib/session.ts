// Signed session tokens. Kept free of database imports so the proxy can use it.
import crypto from "crypto";

const DEV_SECRET = "lifeos-dev-secret-change-in-production";
export const SESSION_COOKIE = "lifeos-session";
export const SESSION_DAYS = 7;

export interface SessionData {
  userId: string;
  email: string;
  twoFactorVerified: boolean;
  /** Fingerprint of the password hash, so changing a password ends old sessions. */
  pv: string;
  createdAt: number;
  expiresAt: number;
}

/** A key only this server can work out, made from the password in DATABASE_URL. Null if that password is short enough to guess. */
function databaseKey(): string | null {
  try {
    const url = process.env.DATABASE_URL ?? "";
    if (new URL(url).password.length < 12) return null;
    return crypto.createHmac("sha256", url).update("life-os session key").digest("hex");
  } catch {
    return null;
  }
}

// Read lazily: `next build` also runs with NODE_ENV=production.
export function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value && value !== DEV_SECRET) return value;
  if (process.env.NODE_ENV !== "production") return DEV_SECRET;
  // The example value is public, so signing with it would let anyone forge a session.
  const key = databaseKey();
  if (key) return key;
  throw new Error(
    "SESSION_SECRET is missing or still set to the public example value. " +
      "Generate one with `openssl rand -hex 32` and set it before starting Life OS.",
  );
}

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest();
}

export function passwordFingerprint(passwordHash: string) {
  return crypto.createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}

export function createSession(
  user: { id: string; email: string; passwordHash: string },
  twoFactorVerified: boolean,
  maxAgeSeconds = SESSION_DAYS * 86400,
): string {
  const data: SessionData = {
    userId: user.id,
    email: user.email,
    twoFactorVerified,
    pv: passwordFingerprint(user.passwordHash),
    createdAt: Date.now(),
    expiresAt: Date.now() + maxAgeSeconds * 1000,
  };
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

export function verifySession(token: string): SessionData | null {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expected = sign(payload);
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as SessionData;
    if (!data.userId || !data.pv || Date.now() > data.expiresAt) return null;
    return data;
  } catch {
    return null;
  }
}

export function readSession(req: Request): SessionData | null {
  const cookie = req.headers.get("cookie") || "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return match ? verifySession(match[1]) : null;
}

export function sessionCookie(req: Request, token: string, maxAgeSeconds = SESSION_DAYS * 86400) {
  // Only mark the cookie Secure when the request is HTTPS, so self-hosting on a
  // plain-HTTP home network keeps working.
  const proto = req.headers.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "");
  const secure = proto.split(",")[0].trim() === "https" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}
