import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { Prisma, type OrderStatus, type PaymentMethod } from "@/generated/prisma/client";
import { quoteCart } from "./pricing";
import { moveStock } from "./stock";
import type { CheckoutInput } from "./validators";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L

export function newOrderReference() {
  const bytes = crypto.randomBytes(8);
  let s = "";
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return `PGH-${s}`;
}

/** Gateway reference for a payment attempt: PGH-XXXXXXXX for the first, PGH-XXXXXXXX-R<base36 time> for retries. */
export function newPaymentRef(orderReference: string, isRetry: boolean) {
  return isRetry ? `${orderReference}-R${Date.now().toString(36).toUpperCase()}` : orderReference;
}

/** Maps a gateway reference back to the order reference. */
export function orderRefFromPaymentRef(paymentRef: string) {
  return paymentRef.split("-").slice(0, 2).join("-");
}

export const STATUS_FLOW: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PROCESSING", "DISPATCHED", "DELIVERED"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Pending payment",
  PAID: "Paid",
  PROCESSING: "Processing",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/**
 * Creates a PENDING_PAYMENT order from a cart. Totals come from quoteCart (DB prices only).
 * Stock is checked here but only decremented once payment is confirmed.
 */
export async function createOrder(input: CheckoutInput, userId: string | null) {
  const quote = await quoteCart(input.items, { promoCode: input.promoCode, state: input.state });
  if (!quote.lines.length) return { ok: false as const, error: "None of the items in your bag are available." };
  if (quote.problems.length) return { ok: false as const, error: quote.problems.join(" "), quote };
  if (input.promoCode && quote.promoError) return { ok: false as const, error: quote.promoError, quote };
  if (!quote.shipping) return { ok: false as const, error: "We couldn't find a delivery rate for that state." };
  // Snapshot cost prices so profit stays correct even if costs change later.
  const costs = new Map(
    (await db.product.findMany({ where: { id: { in: quote.lines.map((l) => l.productId) } }, select: { id: true, costPrice: true } })).map((p) => [p.id, p.costPrice]),
  );

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const order = await db.order.create({
        data: {
          reference: newOrderReference(),
          userId,
          email: input.email,
          customerName: input.customerName,
          phone: input.phone,
          addressLine: input.addressLine,
          city: input.city,
          state: input.state,
          notes: input.notes || null,
          isReseller: Boolean(input.isReseller),
          subtotal: quote.subtotal,
          discount: quote.discount,
          shippingFee: quote.shipping.fee,
          total: quote.total,
          promoCode: quote.promo?.code ?? null,
          paymentMethod: input.paymentMethod as PaymentMethod,
          items: {
            create: quote.lines.map((l) => ({
              variantId: l.variantId,
              productId: l.productId,
              productName: l.productName,
              variantLabel: l.variantLabel,
              sku: l.sku,
              image: l.image,
              unitPrice: l.unitPrice,
              unitCost: costs.get(l.productId) ?? null,
              quantity: l.quantity,
            })),
          },
          events: { create: { status: "PENDING_PAYMENT", note: "Order placed" } },
        },
      });
      return { ok: true as const, order, quote };
    } catch (e) {
      // Retry only on the (very unlikely) reference collision.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
  }
  throw new Error("Could not allocate an order reference");
}

export type ConfirmResult =
  | "confirmed"
  | "already_processed"
  | "duplicate_event"
  | "unknown_order"
  | "amount_mismatch";

/**
 * The ONE place an order becomes PAID. Called by webhooks, the payment-return page and admin.
 *
 * Idempotency guards (any of them alone stops double-processing):
 *  1. PaymentEvent has a unique (provider, eventKey): a replayed webhook fails the insert and the
 *     whole transaction rolls back.
 *  2. The status change is a conditional UPDATE … WHERE status = 'PENDING_PAYMENT'. If two
 *     confirmations race (webhook + return page), exactly one sees count = 1; the other stops.
 *  3. Stock is decremented with UPDATE … WHERE stock >= qty, inside the same transaction, so stock
 *     never goes negative. A shortfall flags the order for staff instead of failing the payment.
 */
export async function confirmPayment(args: {
  provider: PaymentMethod;
  eventKey: string;
  reference: string;
  amountPaid: number; // kobo
  providerRef?: string | null;
  payload: unknown;
  note?: string;
}): Promise<ConfirmResult> {
  try {
    return await db.$transaction(async (tx) => {
      // (1) Record the event. Throws P2002 on a replay.
      await tx.paymentEvent.create({
        data: {
          provider: args.provider,
          eventKey: args.eventKey,
          reference: args.reference,
          payload: (args.payload ?? {}) as Prisma.InputJsonValue,
        },
      });

      const order = await tx.order.findUnique({ where: { reference: args.reference }, include: { items: true } });
      if (!order) return "unknown_order";

      if (args.amountPaid < order.total) {
        await tx.order.update({
          where: { id: order.id },
          data: {
            needsAttention: true,
            adminNote: `Payment of ${args.amountPaid / 100} NGN received via ${args.provider}, but the order total is ${order.total / 100} NGN.`,
          },
        });
        return "amount_mismatch";
      }

      // (2) Only one caller can move PENDING_PAYMENT → PAID.
      const moved = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING_PAYMENT" },
        data: { status: "PAID", paidAt: new Date(), providerRef: args.providerRef ?? undefined, paymentMethod: args.provider },
      });
      if (moved.count === 0) {
        // A second, different successful charge for an already-paid order (e.g. two payment tabs) needs a refund.
        if (args.providerRef && order.providerRef && order.providerRef !== args.providerRef && order.status !== "PENDING_PAYMENT") {
          await tx.order.update({
            where: { id: order.id },
            data: { needsAttention: true, adminNote: `Possible duplicate payment: ${args.provider} ${args.providerRef} (${args.amountPaid / 100} NGN). Check and refund.` },
          });
        }
        return "already_processed";
      }

      // (3) Atomic, non-negative stock decrement.
      let short = false;
      for (const item of order.items) {
        const ok = await moveStock(tx, { variantId: item.variantId, delta: -item.quantity, reason: "SALE", orderRef: order.reference, byName: args.provider });
        if (!ok) short = true;
      }

      if (order.promoCode) {
        await tx.promoCode.updateMany({ where: { code: order.promoCode }, data: { usedCount: { increment: 1 } } });
      }

      await tx.orderEvent.create({
        data: { orderId: order.id, status: "PAID", note: args.note ?? `Payment confirmed (${args.provider})` },
      });

      if (short) {
        await tx.order.update({
          where: { id: order.id },
          data: { needsAttention: true, adminNote: "Paid, but one or more items were out of stock at payment time." },
        });
      }

      if (order.userId) await tx.cartItem.deleteMany({ where: { userId: order.userId } });

      return "confirmed";
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return "duplicate_event";
    throw e;
  }
}

/** Fetch an order for display if the viewer may see it (owner, admin, or holder of the tracking token). */
export async function getViewableOrder(reference: string, viewer: { id: string; role: string } | null, token?: string) {
  const order = await db.order.findUnique({
    where: { reference },
    include: { items: true, events: { orderBy: { createdAt: "asc" } }, proofs: { select: { id: true, fileName: true, createdAt: true } } },
  });
  if (!order) return null;
  const allowed =
    viewer?.role === "ADMIN" ||
    (viewer && order.userId === viewer.id) ||
    (token && token.length === order.accessToken.length &&
      crypto.timingSafeEqual(Buffer.from(token), Buffer.from(order.accessToken)));
  return allowed ? order : null;
}
