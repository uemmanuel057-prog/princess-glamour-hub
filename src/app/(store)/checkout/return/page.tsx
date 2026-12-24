import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { confirmPayment, orderRefFromPaymentRef } from "@/lib/orders";
import { getProvider } from "@/lib/payments";
import { rememberedToken } from "@/lib/checkout-cookie";

export const metadata: Metadata = { title: "Confirming payment", robots: { index: false } };

/**
 * Where Paystack / Monnify send the shopper after paying. We verify with the provider straight away
 * (so the customer sees "Paid" without waiting for the webhook), then show the order.
 * The webhook does the same work; confirmPayment makes whichever arrives second a no-op.
 */
async function Confirm({ searchParams }: { searchParams: PageProps<"/checkout/return">["searchParams"] }) {
  const sp = await searchParams;
  const pick = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;
  const raw = pick("ref") ?? pick("paymentReference") ?? pick("reference");
  if (!raw) redirect("/track");
  const reference = orderRefFromPaymentRef(raw);

  const order = await db.order.findUnique({ where: { reference } });
  if (!order) redirect("/track");

  if (order.status === "PENDING_PAYMENT" && order.paymentMethod !== "MONIEPOINT_TRANSFER") {
    try {
      const verified = await getProvider(order.paymentMethod).verify(order.paymentRef ?? order.reference);
      if (verified?.paid) {
        await confirmPayment({
          provider: order.paymentMethod,
          eventKey: `paid:${verified.providerRef}`,
          reference: order.reference,
          amountPaid: verified.amountPaid,
          providerRef: verified.providerRef,
          payload: { source: "return-page", raw: verified.raw },
        });
      }
    } catch (e) {
      console.error("Return-page verification failed", reference, e); // the webhook will still confirm it
    }
  }

  const user = await getCurrentUser();
  const token = await rememberedToken(reference);
  if (token || (user && (user.id === order.userId || user.role === "ADMIN"))) {
    redirect(`/orders/${reference}${token ? `?t=${token}` : ""}`);
  }

  // Different browser/device: don't reveal the order, point to tracking instead.
  return (
    <VStack gap={5} hAlign="center" className="container-x py-24 text-center">
      <Heading level={1} className="font-display text-5xl">Thank you!</Heading>
      <Text as="p" color="secondary" justify="center" className="max-w-md">
        We&apos;re confirming your payment for order <Text color="accent" weight="semibold">{reference}</Text>. Track it any time with your
        order reference and email address.
      </Text>
      <Button label="Track my order" variant="primary" size="lg" href="/track" />
    </VStack>
  );
}

export default function PaymentReturnPage({ searchParams }: PageProps<"/checkout/return">) {
  return (
    <Suspense fallback={<VStack hAlign="center" className="container-x py-24"><Heading level={1} className="font-display text-3xl">Confirming your payment…</Heading></VStack>}>
      <Confirm searchParams={searchParams} />
    </Suspense>
  );
}
