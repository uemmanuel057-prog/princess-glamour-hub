import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { naira } from "@/lib/money";
import { formatPhone, site, telHref } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { Eyebrow, PageHero, WhatsAppIcon } from "@/components/ui/primitives";
import { ZonesTable } from "./zones-table";
import { ShippingCalculator } from "@/components/store/shipping-calculator";

export const metadata: Metadata = {
  title: "Locations, contact & delivery",
  description: "Visit or contact Princess Glamour Hub in Bayelsa State and Aba, Abia State. Nationwide delivery rates and times.",
  alternates: { canonical: "/locations" },
};

async function Zones() {
  await connection();
  const zones = await db.shippingZone.findMany({ orderBy: { sortOrder: "asc" } });
  const rows = zones.map((z) => ({
    id: z.id,
    zone: z.name,
    states: z.states.includes("*") ? "All other states" : z.states.join(", "),
    fee: naira(z.fee),
    eta: z.etaDays,
  }));
  return (
    <ZonesTable rows={rows} />
  );
}

export default function LocationsPage() {
  return (
    <>
      <PageHero eyebrow="Locations & delivery hub" title="Two offices. One nation.">
        We&apos;re based in Bayelsa State and Aba, Abia State, and we deliver to every state in Nigeria.
      </PageHero>
      <section className="container-x py-14">
        <Grid columns={{ minWidth: 280, max: 2 }} gap={5}>
          {site.locations.map((l) => (
            <Card key={l.name} variant="muted" padding={6}>
              <VStack gap={2}>
                <Eyebrow>{l.name}</Eyebrow>
                <Heading level={2} className="font-display text-4xl">{l.area}</Heading>
                <Text color="secondary">Pick-ups and fittings by appointment. Message us to arrange a time.</Text>
                <Text type="supporting" color="secondary">Mon–Sat, 9am–7pm</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
      </section>
      <section className="container-x grid gap-10 pb-10 lg:grid-cols-2">
        <VStack gap={5}>
          <Heading level={2} className="font-display text-4xl">Call or chat</Heading>
          <VStack as="ul" gap={3}>
            {site.phones.map((p) => (
              <li key={p}><Link href={telHref(p)} size="2xl">{formatPhone(p)}</Link></li>
            ))}
          </VStack>
          <HStack>
            <Button
              label="Chat on WhatsApp"
              size="lg"
              icon={<WhatsAppIcon className="h-4 w-4" />}
              href={whatsappLink(`Hello ${site.name}! I have a question.`)}
              target="_blank"
              rel="noopener noreferrer"
            />
          </HStack>
          <Heading level={2} className="mt-6 font-display text-3xl">Delivery calculator</Heading>
          <ShippingCalculator />
        </VStack>
        <VStack gap={5}>
          <Heading level={2} className="font-display text-4xl">Delivery rates</Heading>
          <Suspense fallback={<Skeleton height={256} radius={4} />}>
            <Zones />
          </Suspense>
          <Text as="p" type="supporting" color="secondary">
            Orders are dispatched once payment is confirmed. See our <Link href="/delivery">delivery</Link> and <Link href="/returns">returns</Link> policies.
          </Text>
        </VStack>
      </section>
    </>
  );
}
