import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { confirmPayment } from "@/lib/orders";

/**
 * OPTIONAL automated confirmation for the Moniepoint bank-transfer fallback.
 *
 * Disabled unless MONIEPOINT_TRANSFER_WEBHOOK_SECRET is set. Point any trusted notifier at it
 * (a Moniepoint business-account notification relay, Zapier/Make, or your own script) and send:
 *
 *   POST /api/webhooks/moniepoint-transfer
 *   x-pgh-signature: hex(HMAC-SHA256(secret, rawBody))
 *   { "reference": "PGH-7K2M9QAB", "amount": 45500, "transactionId": "MPT-123456", "senderName": "ADA OKORO" }
 *
 * `amount` is in naira. The order reference must appear in the transfer narration for the notifier to find it.
 * Idempotent: the same transactionId is only ever applied once.
 */
const body = z.object({
  reference: z.string().regex(/^PGH-[A-Z0-9]{8}$/),
  amount: z.number().positive(),
  transactionId: z.string().min(3).max(100),
  senderName: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  const secret = process.env.MONIEPOINT_TRANSFER_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "not enabled" }, { status: 404 });

  const raw = await req.text();
  const sig = req.headers.get("x-pgh-signature") ?? "";
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const parsed = body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid payload" }, { status: 400 });

  const result = await confirmPayment({
    provider: "MONIEPOINT_TRANSFER",
    eventKey: `transfer:${parsed.data.transactionId}`,
    reference: parsed.data.reference,
    amountPaid: Math.round(parsed.data.amount * 100),
    providerRef: parsed.data.transactionId,
    payload: parsed.data,
    note: `Bank transfer confirmed automatically${parsed.data.senderName ? ` (from ${parsed.data.senderName})` : ""}`,
  });
  return NextResponse.json({ result });
}
