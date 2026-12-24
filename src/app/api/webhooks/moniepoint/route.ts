import { NextResponse } from "next/server";
import { moniepointGatewayProvider, verifyMonnifySignature } from "@/lib/payments/moniepoint";
import { confirmPayment, orderRefFromPaymentRef } from "@/lib/orders";

/**
 * Moniepoint gateway (Monnify) webhook: Monnify dashboard → Developer → Webhook URLs →
 * Transaction completion:  https://<your-domain>/api/webhooks/moniepoint
 *
 * Same guarantees as the Paystack handler: raw-body HMAC-SHA512 signature check (`monnify-signature`),
 * re-verification with the Monnify API, and idempotent order confirmation.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyMonnifySignature(raw, req.headers.get("monnify-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let event: { eventType?: string; eventData?: { paymentReference?: string; transactionReference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  if (event.eventType !== "SUCCESSFUL_TRANSACTION" || !event.eventData?.paymentReference) {
    return NextResponse.json({ ignored: event.eventType ?? "unknown" });
  }

  try {
    const verified = await moniepointGatewayProvider.verify(event.eventData.paymentReference);
    if (!verified?.paid) return NextResponse.json({ ignored: "not paid on verification" });

    const result = await confirmPayment({
      provider: "MONIEPOINT",
      eventKey: `paid:${verified.providerRef}`,
      reference: orderRefFromPaymentRef(verified.reference),
      amountPaid: verified.amountPaid,
      providerRef: verified.providerRef,
      payload: event,
    });
    return NextResponse.json({ result });
  } catch (e) {
    console.error("Moniepoint webhook processing failed", e);
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}
