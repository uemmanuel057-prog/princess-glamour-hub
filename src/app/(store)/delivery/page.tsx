import type { Metadata } from "next";
import { Link } from "@astryxdesign/core/Link";
import { PageHero, ProsePanel } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Delivery information",
  description: "How Princess Glamour Hub delivers across Nigeria: rates, times, dispatch and tracking.",
  alternates: { canonical: "/delivery" },
};

export default function DeliveryPage() {
  return (
    <>
      <PageHero eyebrow="Customer care" title="Delivery">Everything you need to know before your order ships.</PageHero>
      <article className="container-x py-14">
        <ProsePanel>
          <h2>Where we deliver</h2>
          <ul>
            <li>We ship from our offices in <strong>Bayelsa State</strong> and <strong>Aba, Abia State</strong> to all 36 states and the FCT.</li>
            <li>Your delivery fee is calculated at checkout from your state. See all rates on the <Link href="/locations">locations page</Link>.</li>
          </ul>
          <h2>How long it takes</h2>
          <ul>
            <li>Bayelsa & Abia: 1–2 working days.</li>
            <li>South-South & South-East: 2–3 working days.</li>
            <li>Lagos & Abuja: 2–4 working days.</li>
            <li>Rest of Nigeria: 3–5 working days.</li>
          </ul>
          <h2>Dispatch & tracking</h2>
          <ul>
            <li>Orders are dispatched once payment is confirmed. Card and Paystack/Moniepoint checkout payments confirm instantly; bank transfers confirm once our team verifies them.</li>
            <li>Track every step (Paid, Processing, Dispatched, Delivered) from your order page or <Link href="/track">track an order</Link>.</li>
            <li>We share rider or courier details on WhatsApp when available.</li>
          </ul>
          <h2>Payment</h2>
          <ul>
            <li>Pay online by card, bank transfer or USSD through Paystack or Moniepoint.</li>
            <li>Or pay by direct transfer to our Moniepoint business account using your order reference.</li>
            <li>For your safety, only pay into account details shown at checkout or sent from our official WhatsApp number.</li>
          </ul>
        </ProsePanel>
      </article>
    </>
  );
}
