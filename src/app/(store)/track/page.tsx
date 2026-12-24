import type { Metadata } from "next";
import { PageHero } from "@/components/ui/primitives";
import { Card } from "@astryxdesign/core/Card";
import { DeviceZone } from "@/components/ui/zones";
import { TrackForm } from "./track-form";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Track your Princess Glamour Hub order with your order reference and email.",
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return (
    <>
      <PageHero eyebrow="Order tracking" title="Where's my order?">
        Enter the reference from your order (it starts with PGH-) and the email you used at checkout.
      </PageHero>
      <section className="container-x py-14">
        <DeviceZone>
          <Card padding={8} maxWidth={512}>
            <TrackForm />
          </Card>
        </DeviceZone>
      </section>
    </>
  );
}
