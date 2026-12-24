import "server-only";
import crypto from "node:crypto";
import type { PaymentProvider, VerifiedPayment } from "./types";

const API = "https://api.paystack.co";

function secret() {
  return process.env.PAYSTACK_SECRET_KEY || "";
}

async function paystack<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status) throw new Error(`Paystack ${path} failed: ${json?.message ?? res.status}`);
  return json.data as T;
}

/** Paystack signs the RAW request body with HMAC-SHA512 using your secret key. */
export function verifyPaystackSignature(rawBody: string, signature: string | null) {
  if (!signature || !secret()) return false;
  const expected = crypto.createHmac("sha512", secret()).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const paystackProvider: PaymentProvider = {
  method: "PAYSTACK",
  label: "Card, bank transfer or USSD (Paystack)",
  isConfigured: () => Boolean(secret()),

  async initialize(order, callbackUrl) {
    const data = await paystack<{ authorization_url: string; reference: string }>("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: order.email,
        amount: order.total, // already in kobo, computed on the server from DB prices
        currency: "NGN",
        reference: order.paymentRef,
        callback_url: callbackUrl,
        metadata: {
          orderId: order.id,
          orderReference: order.reference,
          custom_fields: [{ display_name: "Customer", variable_name: "customer", value: order.customerName }],
        },
      }),
    });
    return { kind: "redirect", url: data.authorization_url };
  },

  async verify(reference): Promise<VerifiedPayment> {
    const data = await paystack<{ status: string; amount: number; currency: string; reference: string; id: number }>(
      `/transaction/verify/${encodeURIComponent(reference)}`,
    );
    return {
      reference: data.reference,
      amountPaid: data.currency === "NGN" ? data.amount : 0,
      providerRef: String(data.id),
      paid: data.status === "success",
      raw: data,
    };
  },
};
