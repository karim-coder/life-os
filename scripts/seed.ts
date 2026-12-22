// Load sample data into an account:  bun run db:seed you@example.com
import { db } from "../src/lib/db";
import { seedSampleData } from "../src/lib/sample-data";

const email = process.argv[2]?.toLowerCase();
const user = email && (await db.user.findUnique({ where: { email } }));
if (!user) {
  console.error("Usage: bun run db:seed <email of an existing account>");
  process.exit(1);
}
if (await db.item.count({ where: { userId: user.id } })) {
  console.error("That account already has items. Nothing was changed.");
  process.exit(1);
}
await seedSampleData(user.id);
console.log(`Sample data added to ${email}.`);
await db.$disconnect();
