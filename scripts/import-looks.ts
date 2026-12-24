/** Replaces every runway look with the six launch looks in prisma/looks-seed.ts. Run: npm run looks:import */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedLooks } from "../prisma/looks-seed";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL!, max: 1 }, { schema: process.env.DATABASE_SCHEMA || undefined }) });
seedLooks(db, { replace: true })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
