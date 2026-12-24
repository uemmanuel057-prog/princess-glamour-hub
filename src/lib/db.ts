import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// One client per server instance (also survives hot reload in dev).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  // DATABASE_URL locally; on Netlify, Netlify Database provides NETLIFY_DB_URL.
  // Without either, fail on the first query rather than at import, so `next build` still works.
  const connectionString =
    process.env.DATABASE_URL || process.env.NETLIFY_DB_URL || "postgresql://database-url-not-set.invalid/none";
  const adapter = new PrismaPg({
    connectionString,
    // Local `prisma dev` accepts one connection at a time: set DATABASE_POOL_MAX=1 there.
    max: Number(process.env.DATABASE_POOL_MAX) || 10,
    // Drop idle connections before poolers (Supabase/PgBouncer) close them under us.
    idleTimeoutMillis: 20_000,
  }, {
    // Postgres schema holding the store's tables (default "public"). The hosted store uses "pgh"
    // so it can share a Supabase database with other apps without clashing.
    schema: process.env.DATABASE_SCHEMA || undefined,
  });
  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
