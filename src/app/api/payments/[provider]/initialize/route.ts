import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getProvider } from "@/lib/payments";
import { getViewableOrder, newPaymentRef } from "@/lib/orders";
import { site } from "@/lib/site";
import type { PaymentMethod } from "@/generated/prisma/client";

const PROVIDERS: Record<string, PaymentMethod> = {
  paystack: "PAYSTACK",
  moniepoint: "MONIEPOINT",
  "moniepoint-transfer": "MONIEPOINT_TRANSFER",
};

const body = z.object({ reference: z.string().min(4).max(32), token: z.string().max(64).optional() });

/**
 * (Re)start payment for an existing PENDING order: POST /api/payments/paystack/initialize, etc.
 * The amount is always the order total stored on the server.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/payments/[provider]/initialize">) {
  const { provider: slug } = await ctx.params;
  const method = PROVIDERS[slug];
  if (!method) return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  const provider = getProvider(method);
  if (!provider.isConfigured()) return NextResponse.json({ error: "This payment option isn't available." }, { status: 400 });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const order = await getViewableOrder(parsed.data.reference, await getCurrentUser(), parsed.data.token);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status !== "PENDING_PAYMENT") return NextResponse.json({ error: "This order is already paid or closed." }, { status: 409 });

  // Gateways reject a reused reference, so each new attempt gets its own (PGH-XXXX-R<time>).
  const paymentRef = newPaymentRef(order.reference, Boolean(order.paymentRef));
  try {
    const init = await provider.initialize(
      { ...order, paymentRef },
      `${site.url}/checkout/return?ref=${encodeURIComponent(order.reference)}`,
    );
    if (init.kind === "redirect") {
      await db.order.update({
        where: { id: order.id },
        data: { paymentMethod: method, paymentRef, providerRef: init.providerRef ?? null },
      });
      return NextResponse.json({ redirectUrl: init.url });
    }
    await db.order.update({ where: { id: order.id }, data: { paymentMethod: method } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Payment re-initialization failed", order.reference, e);
    return NextResponse.json({ error: "The payment page couldn't be opened. Please try again or pay by transfer." }, { status: 502 });
  }
}
