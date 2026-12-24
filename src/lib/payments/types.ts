import type { PaymentMethod } from "@/generated/prisma/client";

export type PayableOrder = {
  id: string;
  reference: string;
  /** Unique per payment attempt. See newPaymentRef() in lib/orders. */
  paymentRef: string;
  email: string;
  customerName: string;
  total: number; // kobo
};

export type InitResult =
  /** Send the shopper to a hosted payment page. */
  | { kind: "redirect"; url: string; providerRef?: string }
  /** Show bank-transfer instructions on our own page. */
  | { kind: "instructions" };

export type VerifiedPayment = {
  reference: string;
  amountPaid: number; // kobo
  providerRef: string;
  paid: boolean;
  raw: unknown;
};

/**
 * Strategy interface implemented by each payment provider.
 * Secret keys are read from process.env on the server only.
 */
export interface PaymentProvider {
  method: PaymentMethod;
  label: string;
  isConfigured(): boolean;
  initialize(order: PayableOrder, callbackUrl: string): Promise<InitResult>;
  /** Ask the provider directly whether a reference is paid. Null when not applicable. */
  verify(reference: string): Promise<VerifiedPayment | null>;
}
