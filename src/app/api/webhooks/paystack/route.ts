import { NextResponse } from "next/server";
import { verifyPaystackSignature, paystackProvider } from "@/lib/payments/paystack";
import { confirmPayment, orderRefFromPaymentRef } from "@/lib/orders";

/**
 * Paystack webhook: Dashboard → Settings → API Keys & Webhooks → Webhook URL:
 *   https://<your-domain>/api/webhooks/paystack
 *
 * Security & reliability:
 *  - The signature is checked against the RAW body (req.text()), before JSON parsing.
 *  - The event is re-verified with Paystack's API, so a leaked secret alone can't mark orders paid.
 *  - Processing is idempotent (see confirmPayment): Paystack retries are harmless.
 *  - We answer 200 for anything we've handled or deliberately ignore, and 5xx only when we want a retry.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyPaystackSignature(raw, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string; id?: number } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  if (event.event !== "charge.success" || !event.data?.reference) {
    return NextResponse.json({ ignored: event.event ?? "unknown" });
  }

  try {
    const verified = await paystackProvider.verify(event.data.reference);
    if (!verified?.paid) return NextResponse.json({ ignored: "not paid on verification" });

    const result = await confirmPayment({
      provider: "PAYSTACK",
      eventKey: `paid:${verified.providerRef}`,
      reference: orderRefFromPaymentRef(verified.reference),
      amountPaid: verified.amountPaid,
      providerRef: verified.providerRef,
      payload: event,
    });
    return NextResponse.json({ result });
  } catch (e) {
    console.error("Paystack webhook processing failed", e);
    return NextResponse.json({ error: "processing failed" }, { status: 500 }); // Paystack will retry
  }
}
