// Before v2, data was not tied to an account. This hands every ownerless item,
// project, review and tag to one account.
//
//   bun run db:claim                      show how much is ownerless
//   bun run db:claim you@example.com      give it all to that account
import { db } from "../src/lib/db";
import { claimOrphans } from "../src/lib/ownership";

const where = { userId: null };
const [items, projects, reviews, tags, users] = await Promise.all([
  db.item.count({ where }), db.project.count({ where }), db.review.count({ where }), db.tag.count({ where }), db.user.count(),
]);
console.log(`Ownerless: ${items} items, ${projects} projects, ${reviews} reviews, ${tags} tags. Accounts: ${users}.`);

const email = process.argv[2]?.toLowerCase();
if (email) {
  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No account for ${email}. Nothing was changed.`);
    process.exit(1);
  }
  console.log(`Moved ${await claimOrphans(user.id, true)} rows to ${email}.`);
}
await db.$disconnect();
