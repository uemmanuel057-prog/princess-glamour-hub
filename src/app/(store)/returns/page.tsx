import type { Metadata } from "next";
import { PageHero, ProsePanel } from "@/components/ui/primitives";
import { formatPhone, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Returns & exchanges",
  description: "Princess Glamour Hub returns and exchange policy.",
  alternates: { canonical: "/returns" },
};

export default function ReturnsPage() {
  return (
    <>
      <PageHero eyebrow="Customer care" title="Returns & exchanges">We want you to love every piece.</PageHero>
      <article className="container-x py-14">
        <ProsePanel>
          <h2>Wrong or damaged items</h2>
          <p>Every item is checked before dispatch. If something arrives wrong or damaged, contact us within <strong>48 hours</strong> of delivery with photos and your order reference, and we&apos;ll replace it or refund you.</p>
          <h2>Size exchanges</h2>
          <ul>
            <li>Exchanges for a different size are possible within <strong>3 days</strong> of delivery.</li>
            <li>Items must be unworn, unwashed and have all tags attached.</li>
            <li>Return delivery for size exchanges is paid by the customer; we cover the cost of sending the new size within our home states.</li>
          </ul>
          <h2>Items we can&apos;t take back</h2>
          <ul>
            <li>For hygiene reasons, earrings, face caps and some accessories can&apos;t be returned unless faulty.</li>
            <li>Sale items can be exchanged for size but not refunded, unless faulty.</li>
          </ul>
          <h2>How to start a return</h2>
          <p>Message us on WhatsApp or call {site.phones.map(formatPhone).join(" or ")} with your order reference. Refunds are sent to the original payment method within 5 working days of receiving the item.</p>
        </ProsePanel>
      </article>
    </>
  );
}
