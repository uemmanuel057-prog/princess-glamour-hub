// Runs during the Netlify build: gives any starter runway look that has no photo yet its photo
// from content/lookbook. Looks that already have a photo (including ones changed in Admin) are left alone.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { LOOKS } from "../prisma/looks-seed";
import { makeLookPhoto } from "../src/lib/look-photo";

async function main() {
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!url) return console.log("fill-look-photos: no database configured, skipping");
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url, max: 1 }, { schema: process.env.DATABASE_SCHEMA || undefined }),
  });
  try {
    for (const l of LOOKS) {
      const missing = await db.look.findMany({ where: { title: l.title, photo: null }, select: { id: true } });
      if (!missing.length) continue;
      const photo = await makeLookPhoto(await readFile(join(process.cwd(), "content", "lookbook", l.file)));
      await db.look.updateMany({
        where: { id: { in: missing.map((m) => m.id) } },
        data: { photo: new Uint8Array(photo.webp), width: photo.width, height: photo.height },
      });
      console.log(`fill-look-photos: added the photo for "${l.title}"`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  // Never fail the deploy over this; the runway just skips looks without a photo.
  console.error("fill-look-photos failed:", e);
});
