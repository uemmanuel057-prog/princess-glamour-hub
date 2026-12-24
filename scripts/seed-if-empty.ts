// Runs during the Netlify build: fills a brand-new, empty database with the starter catalogue
// (prisma/seed.ts). Once the shop has categories it does nothing, so Admin edits are never overwritten.
import "dotenv/config";
import { execSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!url) return console.log("seed-if-empty: no database configured, skipping");
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url, max: 1 }, { schema: process.env.DATABASE_SCHEMA || undefined }),
  });
  const count = await db.category.count().finally(() => db.$disconnect());
  if (count > 0) return console.log("seed-if-empty: the shop already has products, skipping");
  console.log("seed-if-empty: empty database, adding the starter catalogue…");
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
