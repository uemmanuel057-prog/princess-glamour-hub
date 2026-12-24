import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { naira } from "@/lib/money";
import { GridSkeleton, ProductRail } from "@/components/store/rails";
import { Eyebrow, PageHero, SectionHeading } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Sales & promotions",
  description: "Current Princess Glamour Hub sales, promo codes, bundle deals and reseller pricing.",
  alternates: { canonical: "/sale" },
};

async function PromoCodes() {
  await connection();
  const now = new Date();
  const promos = await db.promoCode.findMany({
    where: { isActive: true, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    orderBy: { createdAt: "asc" },
  });
  if (!promos.length) return null;
  return (
    <Grid columns={{ minWidth: 280, max: 2 }} gap={5}>
      {promos.map((p) => (
        <Card key={p.id} variant="muted" padding={6}>
          <VStack gap={2}>
            <Eyebrow>Promo code</Eyebrow>
            <Text type="code" size="3xl" color="accent">{p.code}</Text>
            <Text color="secondary">{p.description ?? (p.type === "PERCENT" ? `${p.value}% off` : `${naira(p.value)} off`)}</Text>
            {p.endsAt && <Text type="supporting" color="secondary">Ends {p.endsAt.toLocaleDateString("en-NG", { dateStyle: "medium" })}</Text>}
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

export default function SalePage() {
  return (
    <>
      <PageHero eyebrow="Sales & promotions" title="The Golden Season Sale">
        Special prices on selected tops, joggers and accessories while stock lasts. Add a promo code at checkout.
      </PageHero>
      <section className="container-x py-12">
        <Suspense fallback={null}>
          <PromoCodes />
        </Suspense>
      </section>
      <section className="container-x py-6">
        <SectionHeading eyebrow="Marked down" title="On sale now" />
        <Suspense fallback={<GridSkeleton count={8} />}>
          <ProductRail where={{ compareAt: { not: null } }} take={12} />
        </Suspense>
      </section>
      <section className="container-x py-12">
        <Grid columns={{ minWidth: 240, max: 3 }} gap={5}>
          {[
            { t: "Bundle & save", d: "Buy any 3 items and save on the set. Tracksuit sets are already bundle-priced." },
            { t: "Flash drops", d: "Weekly limited drops on WhatsApp first. Save our number so you don't miss them." },
            { t: "Reseller tiers", d: "Buying 6+ pieces to resell? Get tiered wholesale pricing." },
          ].map((x) => (
            <Card key={x.t} variant="muted" padding={6}>
              <VStack gap={2}>
                <Heading level={3} className="font-display text-2xl">{x.t}</Heading>
                <Text color="secondary">{x.d}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <HStack className="mt-8">
          <Button label="See reseller pricing" variant="primary" href="/wholesale" />
        </HStack>
      </section>
    </>
  );
}
