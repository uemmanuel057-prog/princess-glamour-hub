import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { cartInputSchema } from "@/lib/validators";
import { variantLabel } from "@/lib/pricing";

const body = z.object({ items: cartInputSchema });

async function serverCart(userId: string) {
  const rows = await db.cartItem.findMany({
    where: { userId },
    include: { variant: { include: { product: true } } },
    orderBy: { updatedAt: "asc" },
  });
  return rows
    .filter((r) => r.variant.isActive && r.variant.product.status === "ACTIVE" && r.variant.stock > 0)
    .map((r) => ({
      variantId: r.variantId,
      productId: r.variant.productId,
      slug: r.variant.product.slug,
      name: r.variant.product.name,
      variantLabel: variantLabel(r.variant),
      image: r.variant.product.images[0] ?? null,
      unitPrice: r.variant.price ?? r.variant.product.price,
      quantity: Math.min(r.quantity, r.variant.stock),
      maxStock: r.variant.stock,
    }));
}

async function validVariantIds(ids: string[]) {
  const rows = await db.variant.findMany({ where: { id: { in: ids } }, select: { id: true } });
  return new Set(rows.map((r) => r.id));
}

/** POST: merge the guest bag into the account and return the combined bag. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ signedIn: false }); // guests are normal, not an error
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const valid = await validVariantIds(parsed.data.items.map((i) => i.variantId));
  for (const item of parsed.data.items) {
    if (!valid.has(item.variantId)) continue;
    const existing = await db.cartItem.findUnique({ where: { userId_variantId: { userId: user.id, variantId: item.variantId } } });
    await db.cartItem.upsert({
      where: { userId_variantId: { userId: user.id, variantId: item.variantId } },
      update: { quantity: Math.max(existing?.quantity ?? 0, item.quantity) },
      create: { userId: user.id, variantId: item.variantId, quantity: item.quantity },
    });
  }
  return NextResponse.json({ lines: await serverCart(user.id) });
}

/** PUT: replace the account bag with the client's current bag. */
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "signed_out" }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const valid = await validVariantIds(parsed.data.items.map((i) => i.variantId));
  const items = parsed.data.items.filter((i) => valid.has(i.variantId));
  await db.$transaction([
    db.cartItem.deleteMany({ where: { userId: user.id } }),
    db.cartItem.createMany({ data: items.map((i) => ({ userId: user.id, variantId: i.variantId, quantity: i.quantity })), skipDuplicates: true }),
  ]);
  return NextResponse.json({ ok: true });
}
