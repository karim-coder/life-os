import { db } from "@/lib/db";
import { ok, parseBody } from "@/lib/api";
import { denyDemo } from "@/lib/demo";
import { withUser } from "@/lib/route";
import { InputError } from "@/lib/validate";
import { assertAllowedBaseUrl } from "@/lib/ai-provider";

export const dynamic = "force-dynamic";

const DEFAULT_PREFS = {
  aiEnabled: true,
  aiSmartInbox: true,
  aiProvider: "z-ai-sdk", // z-ai-sdk | openai-compatible | custom
  aiApiKey: "",
  aiBaseUrl: "",
  aiModel: "",
};
type Prefs = typeof DEFAULT_PREFS;

async function load(userId: string): Promise<Prefs> {
  const row = await db.setting.findUnique({ where: { id: `prefs-${userId}` } });
  return { ...DEFAULT_PREFS, ...(row ? JSON.parse(row.value) : {}) };
}

// The API key is write-only: clients learn whether one is saved, never its value.
function publicPrefs({ aiApiKey, ...rest }: Prefs) {
  return { ...rest, hasApiKey: !!aiApiKey };
}

// GET /api/preferences
export const GET = withUser(async (_req, { userId }) => ok(publicPrefs(await load(userId))));

// PATCH /api/preferences
export const PATCH = withUser(async (req, { user }) => {
  denyDemo(user);
  const body = await parseBody(req);
  const prefs: any = await load(user.id);
  for (const k of Object.keys(DEFAULT_PREFS) as (keyof Prefs)[]) {
    if (body[k] === undefined) continue;
    if (typeof body[k] !== typeof DEFAULT_PREFS[k] || String(body[k]).length > 500) throw new InputError(`Invalid ${k}`);
    prefs[k] = body[k];
  }
  if (!["z-ai-sdk", "openai-compatible", "custom"].includes(prefs.aiProvider)) throw new InputError("Unknown AI provider");
  if (body.aiBaseUrl) {
    try {
      assertAllowedBaseUrl(body.aiBaseUrl);
    } catch (e: any) {
      throw new InputError(e.message);
    }
  }
  const id = `prefs-${user.id}`;
  const value = JSON.stringify(prefs);
  await db.setting.upsert({ where: { id }, update: { value }, create: { id, value } });
  return ok(publicPrefs(prefs));
});
