import type { Metadata } from "next";
import { PageHero, ProsePanel } from "@/components/ui/primitives";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy & terms",
  description: "Privacy policy and terms of sale for Princess Glamour Hub.",
  alternates: { canonical: "/policies" },
};

export default function PoliciesPage() {
  return (
    <>
      <PageHero eyebrow="Policies" title="Privacy & terms" />
      <article className="container-x py-14">
        <ProsePanel>
          <p><em>This is a starting draft. Have it reviewed before launch.</em></p>
          <h2>Privacy</h2>
          <ul>
            <li>We collect only what we need to deliver your order and support you: name, email, phone, delivery address and order history.</li>
            <li>Card details are entered on Paystack or Moniepoint&apos;s secure pages. {site.name} never sees or stores your card number.</li>
            <li>Bank-transfer receipts you upload are used only to confirm your payment.</li>
            <li>We never sell your data. We use it to process orders and, if you agree, to tell you about new drops.</li>
            <li>To see or delete your data, contact us on WhatsApp or by phone.</li>
          </ul>
          <h2>Terms of sale</h2>
          <ul>
            <li>Prices are in Nigerian Naira and include VAT where applicable. Delivery is charged separately at checkout.</li>
            <li>An order is confirmed once payment is received. If an item sells out before payment, we&apos;ll offer an alternative or a full refund.</li>
            <li>Promo codes can&apos;t be combined, and may have minimum spends and end dates.</li>
            <li>Product colours may vary slightly from photos due to screen settings.</li>
          </ul>
          <h2>Cookies</h2>
          <p>We use essential cookies to keep you signed in and remember your bag. We don&apos;t use advertising cookies.</p>
        </ProsePanel>
      </article>
    </>
  );
}
