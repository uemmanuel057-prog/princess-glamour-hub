import { NextResponse } from "next/server";
import { z } from "zod";
import { quoteCart } from "@/lib/pricing";
import { cartInputSchema } from "@/lib/validators";

const body = z.object({
  items: cartInputSchema,
  promoCode: z.string().max(32).optional().nullable(),
  state: z.string().max(40).optional().nullable(),
});

/** Server-calculated totals for the checkout summary. Same function the order is charged with. */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const q = await quoteCart(parsed.data.items, { promoCode: parsed.data.promoCode, state: parsed.data.state });
  return NextResponse.json(q);
}
