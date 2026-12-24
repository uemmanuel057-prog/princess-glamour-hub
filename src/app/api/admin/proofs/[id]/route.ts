import { db } from "@/lib/db";
import { getAdminOrNull } from "@/lib/auth";

/** Streams an uploaded transfer receipt to signed-in admins only. */
export async function GET(_: Request, ctx: RouteContext<"/api/admin/proofs/[id]">) {
  if (!(await getAdminOrNull())) return new Response("Not found", { status: 404 });
  const { id } = await ctx.params;
  const proof = await db.paymentProof.findUnique({ where: { id } });
  if (!proof) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(proof.data), {
    headers: {
      "Content-Type": proof.mimeType,
      "Content-Disposition": `inline; filename="${proof.fileName.replace(/[^\w.\- ]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
