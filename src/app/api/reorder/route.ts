import { NextResponse } from "next/server";
import { z } from "zod";
import { quoteCart } from "@/lib/pricing";
import { cartInputSchema } from "@/lib/validators";

/** Returns bag lines (current price & stock) for a previous order's items. */
export async function POST(req: Request) {
  const parsed = z.object({ items: cartInputSchema }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ lines: [] }, { status: 400 });
  const q = await quoteCart(parsed.data.items, {});
  return NextResponse.json({
    lines: q.lines.map((l) => ({
      variantId: l.variantId,
      productId: l.productId,
      slug: l.slug,
      name: l.productName,
      variantLabel: l.variantLabel,
      image: l.image,
      unitPrice: l.unitPrice,
      quantity: l.quantity,
      maxStock: l.stock,
    })),
  });
}
