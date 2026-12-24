import { db } from "@/lib/db";

/** Serves a runway model photo from the DB. URLs carry ?v=<updatedAt>, so the image can be cached forever. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const look = await db.look.findUnique({ where: { id }, select: { photo: true } });
  if (!look?.photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(look.photo), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
