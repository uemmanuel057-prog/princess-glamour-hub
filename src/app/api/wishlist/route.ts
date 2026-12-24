import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const body = z.object({ productIds: z.array(z.string().min(1).max(64)).max(200) });

async function serverWishlist(userId: string) {
  const rows = await db.wishlistItem.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  const products = await db.product.findMany({
    where: { id: { in: rows.map((r) => r.productId) }, status: "ACTIVE" },
    select: { id: true, slug: true, name: true, images: true, price: true },
  });
  return rows.flatMap((r) => {
    const p = products.find((x) => x.id === r.productId);
    return p ? [{ productId: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? null, price: p.price }] : [];
  });
}

async function validIds(ids: string[]) {
  const rows = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true } });
  return rows.map((r) => r.id);
}

/** POST: merge guest wishlist into the account. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ signedIn: false }); // guests are normal, not an error
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const ids = await validIds(parsed.data.productIds);
  await db.wishlistItem.createMany({ data: ids.map((productId) => ({ userId: user.id, productId })), skipDuplicates: true });
  return NextResponse.json({ items: await serverWishlist(user.id) });
}

/** PUT: replace the account wishlist. */
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "signed_out" }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const ids = await validIds(parsed.data.productIds);
  await db.$transaction([
    db.wishlistItem.deleteMany({ where: { userId: user.id } }),
    db.wishlistItem.createMany({ data: ids.map((productId) => ({ userId: user.id, productId })), skipDuplicates: true }),
  ]);
  return NextResponse.json({ ok: true });
}
