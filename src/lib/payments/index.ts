import "server-only";
import type { PaymentMethod } from "@/generated/prisma/client";
import type { PaymentProvider } from "./types";
import { paystackProvider } from "./paystack";
import { moniepointGatewayProvider, moniepointTransferProvider } from "./moniepoint";

const providers: Record<PaymentMethod, PaymentProvider> = {
  PAYSTACK: paystackProvider,
  MONIEPOINT: moniepointGatewayProvider,
  MONIEPOINT_TRANSFER: moniepointTransferProvider,
};

export function getProvider(method: PaymentMethod) {
  return providers[method];
}

/** Payment options to show at checkout: only those whose credentials are configured. */
export function availablePaymentMethods() {
  return Object.values(providers)
    .filter((p) => p.isConfigured())
    .map((p) => ({ method: p.method, label: p.label }));
}

export type { PaymentProvider } from "./types";
