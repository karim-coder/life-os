import { db } from "./db";
import { InputError } from "./validate";

/**
 * Counts attempts in the database so the limit holds across serverless
 * instances. Throws a 429 once `max` attempts were made within the window.
 */
export async function limitAttempts(key: string, max: number, windowMinutes: number) {
  const id = `rl-${key}`;
  const now = Date.now();
  const row = await db.setting.findUnique({ where: { id } });
  const [count, resetAt] = row ? row.value.split(":").map(Number) : [0, 0];
  const active = resetAt > now;
  if (active && count >= max) {
    const minutes = Math.ceil((resetAt - now) / 60_000);
    throw new InputError(`Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`, 429);
  }
  const value = active ? `${count + 1}:${resetAt}` : `1:${now + windowMinutes * 60_000}`;
  await db.setting.upsert({ where: { id }, update: { value }, create: { id, value } });
}

export async function clearAttempts(key: string) {
  await db.setting.deleteMany({ where: { id: `rl-${key}` } });
}
