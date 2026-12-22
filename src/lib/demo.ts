import { db } from "./db";
import { hashPassword } from "./auth";
import { wipeUserData } from "./ownership";
import { seedSampleData } from "./sample-data";
import { InputError } from "./validate";
import { DAY } from "./days";

export const DEMO_EMAIL = "demo@gmail.com";
export const DEMO_PASSWORD = "Password123";
export const demoEnabled = () => process.env.DISABLE_DEMO !== "true";
export const isDemo = (user: { email: string }) => demoEnabled() && user.email === DEMO_EMAIL;

/** Everyone shares the demo account, so nobody may lock the others out of it. */
export function denyDemo(user: { email: string }) {
  if (isDemo(user)) throw new InputError("Not available in the demo account. Create a free account to use this.", 403);
}

/** The shared demo user, with sample data rebuilt daily so its dates stay current. */
export async function prepareDemoUser() {
  const user =
    (await db.user.findUnique({ where: { email: DEMO_EMAIL } })) ??
    (await db.user.create({
      data: { email: DEMO_EMAIL, name: "Alex", passwordHash: await hashPassword(DEMO_PASSWORD) },
    }));

  const id = "demo-seeded-at";
  const seeded = await db.setting.findUnique({ where: { id } });
  if (!seeded || Date.now() - Number(seeded.value) > DAY) {
    // Claim the slot first so two visitors arriving together don't both seed.
    const value = String(Date.now());
    const claimed = seeded
      ? (await db.setting.updateMany({ where: { id, value: seeded.value }, data: { value } })).count
      : (await db.setting.createMany({ data: [{ id, value }], skipDuplicates: true })).count;
    if (claimed) {
      try {
        await wipeUserData(user.id);
        await seedSampleData(user.id);
      } catch (e) {
        await db.setting.deleteMany({ where: { id } }); // let the next visitor retry
        throw e;
      }
    }
  }
  return user;
}
