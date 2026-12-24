import "dotenv/config";
import { defineConfig } from "prisma/config";

// The CLI (migrate, db push, studio) needs a direct connection.
// On Supabase, DATABASE_URL is the pooled URL used by the app and DIRECT_URL is the direct one.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
