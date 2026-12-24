import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validators";
import { createOrder, newPaymentRef } from "@/lib/orders";
import { getProvider } from "@/lib/payments";
import { rememberOrder } from "@/lib/checkout-cookie";
import { site } from "@/lib/site";

/**
 * Creates the order from DB prices, then starts payment with the chosen provider.
 * The client never sends prices; only variant ids and quantities.
 */
export async function POST(req: Request) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check your details." }, { status: 400 });
  }
  const input = parsed.data;
  const provider = getProvider(input.paymentMethod);
  if (!provider.isConfigured()) {
    return NextResponse.json({ error: "That payment option isn't available right now. Please choose another." }, { status: 400 });
  }

  const user = await getCurrentUser();
  const created = await createOrder(input, user?.id ?? null);
  if (!created.ok) return NextResponse.json({ error: created.error }, { status: 409 });
  const { order } = created;

  if (user && input.saveAddress) {
    const hasDefault = await db.address.count({ where: { userId: user.id, isDefault: true } });
    await db.address.create({
      data: {
        userId: user.id,
        fullName: input.customerName,
        phone: input.phone,
        line1: input.addressLine,
        city: input.city,
        state: input.state,
        isDefault: hasDefault === 0,
      },
    });
  }

  await rememberOrder(order.reference, order.accessToken);
  const orderUrl = `/orders/${order.reference}?t=${order.accessToken}`;

  try {
    const paymentRef = newPaymentRef(order.reference, false);
    const init = await provider.initialize(
      { ...order, paymentRef },
      `${site.url}/checkout/return?ref=${encodeURIComponent(order.reference)}`,
    );
    if (init.kind === "redirect") {
      await db.order.update({ where: { id: order.id }, data: { paymentRef, providerRef: init.providerRef ?? null } });
      return NextResponse.json({ reference: order.reference, redirectUrl: init.url, orderUrl });
    }
    return NextResponse.json({ reference: order.reference, orderUrl });
  } catch (e) {
    console.error("Payment initialization failed", order.reference, e);
    // The order exists; the customer can retry or switch to bank transfer from the order page.
    return NextResponse.json({
      reference: order.reference,
      orderUrl,
      warning: "We couldn't open the payment page. Your order is saved: you can try again or pay by transfer.",
    });
  }
}
