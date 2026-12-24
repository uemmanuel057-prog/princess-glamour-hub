import "server-only";
import crypto from "node:crypto";
import type { PaymentProvider, VerifiedPayment } from "./types";

/**
 * Moniepoint's online payment gateway is Monnify (a Moniepoint company).
 * API docs: https://developers.monnify.com. Credentials come from the Monnify dashboard
 * (Developer → API Keys & Contracts). Amounts are sent and received in NAIRA, not kobo.
 */

const cfg = () => ({
  apiKey: process.env.MONNIFY_API_KEY || "",
  secretKey: process.env.MONNIFY_SECRET_KEY || "",
  contractCode: process.env.MONNIFY_CONTRACT_CODE || "",
  baseUrl: (process.env.MONNIFY_BASE_URL || "https://sandbox.monnify.com").replace(/\/$/, ""),
});

let cachedToken: { token: string; expiresAt: number } | null = null;

async function accessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.token;
  const { apiKey, secretKey, baseUrl } = cfg();
  const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString("base64")}` },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as {
    requestSuccessful?: boolean;
    responseMessage?: string;
    responseBody?: { accessToken: string; expiresIn: number };
  } | null;
  if (!res.ok || !json?.requestSuccessful || !json.responseBody) {
    throw new Error(`Monnify login failed: ${json?.responseMessage ?? res.status}`);
  }
  cachedToken = { token: json.responseBody.accessToken, expiresAt: Date.now() + json.responseBody.expiresIn * 1000 };
  return cachedToken.token;
}

async function monnify<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${cfg().baseUrl}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as {
    requestSuccessful?: boolean;
    responseMessage?: string;
    responseBody?: T;
  } | null;
  if (!res.ok || !json?.requestSuccessful) throw new Error(`Monnify ${path} failed: ${json?.responseMessage ?? res.status}`);
  return json.responseBody as T;
}

/** Monnify signs the RAW body with HMAC-SHA512 using your secret key, sent in the `monnify-signature` header. */
export function verifyMonnifySignature(rawBody: string, signature: string | null) {
  const { secretKey } = cfg();
  if (!signature || !secretKey) return false;
  const expected = crypto.createHmac("sha512", secretKey).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const moniepointGatewayProvider: PaymentProvider = {
  method: "MONIEPOINT",
  label: "Moniepoint checkout (card, transfer, USSD)",
  isConfigured: () => {
    const c = cfg();
    return Boolean(c.apiKey && c.secretKey && c.contractCode);
  },

  async initialize(order, callbackUrl) {
    const body = await monnify<{ checkoutUrl: string; transactionReference: string }>(
      "/api/v1/merchant/transactions/init-transaction",
      {
        method: "POST",
        body: JSON.stringify({
          amount: order.total / 100,
          customerName: order.customerName,
          customerEmail: order.email,
          paymentReference: order.paymentRef,
          paymentDescription: `Princess Glamour Hub order ${order.reference}`,
          currencyCode: "NGN",
          contractCode: cfg().contractCode,
          redirectUrl: callbackUrl,
          paymentMethods: ["CARD", "ACCOUNT_TRANSFER", "USSD"],
        }),
      },
    );
    return { kind: "redirect", url: body.checkoutUrl, providerRef: body.transactionReference };
  },

  async verify(reference): Promise<VerifiedPayment> {
    const body = await monnify<{
      paymentStatus: string;
      amountPaid: number | string;
      paymentReference: string;
      transactionReference: string;
      currencyCode?: string;
    }>(`/api/v2/merchant/transactions/query?paymentReference=${encodeURIComponent(reference)}`);
    return {
      reference: body.paymentReference,
      amountPaid: body.currencyCode && body.currencyCode !== "NGN" ? 0 : Math.round(Number(body.amountPaid) * 100),
      providerRef: body.transactionReference,
      paid: body.paymentStatus === "PAID",
      raw: body,
    };
  },
};

/** Bank details for the manual Moniepoint transfer fallback. Public by design: customers need them. */
export function transferAccount() {
  return {
    bank: process.env.MONIEPOINT_TRANSFER_BANK || "Moniepoint MFB",
    accountName: process.env.MONIEPOINT_TRANSFER_ACCOUNT_NAME || "Princess Glamour Hub",
    accountNumber: process.env.MONIEPOINT_TRANSFER_ACCOUNT_NUMBER || "",
  };
}

/**
 * Fallback: the customer pays by bank transfer into the Moniepoint business account,
 * quoting the order reference. Staff confirm it in Admin (or an automated
 * notification hits /api/webhooks/moniepoint-transfer).
 */
export const moniepointTransferProvider: PaymentProvider = {
  method: "MONIEPOINT_TRANSFER",
  label: "Bank transfer to our Moniepoint account",
  isConfigured: () => Boolean(transferAccount().accountNumber),
  async initialize() {
    return { kind: "instructions" };
  },
  async verify() {
    return null; // confirmed by staff or the transfer-notification webhook
  },
};
