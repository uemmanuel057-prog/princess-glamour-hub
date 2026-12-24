import type { Metadata } from "next";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Eyebrow, PageHero } from "@/components/ui/primitives";
import { DeviceZone } from "@/components/ui/zones";
import { WholesaleForm } from "./wholesale-form";

export const metadata: Metadata = {
  title: "Resellers & wholesale",
  description: "Start or grow your fashion business with Princess Glamour Hub reseller and wholesale pricing.",
  alternates: { canonical: "/wholesale" },
};

const tiers = [
  { name: "Starter", qty: "6–11 pieces", off: "10% off" },
  { name: "Boss", qty: "12–29 pieces", off: "15% off" },
  { name: "Empire", qty: "30+ pieces", off: "20% off + priority restocks" },
];

export default function WholesalePage() {
  return (
    <>
      <PageHero eyebrow="Resellers & wholesale" title="Build your own fashion business">
        Get quality stock at tiered prices, product photos you can post, and a team that wants you to win.
      </PageHero>
      <section className="container-x py-14">
        <Grid columns={{ minWidth: 220, max: 3 }} gap={5}>
          {tiers.map((t) => (
            <Card key={t.name} variant="muted" padding={6}>
              <VStack gap={2}>
                <Eyebrow>{t.qty}</Eyebrow>
                <Heading level={2} className="font-display text-4xl">{t.name}</Heading>
                <Text type="large" color="accent">{t.off}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
      </section>
      <section className="container-x grid gap-12 pb-10 lg:grid-cols-[1fr_1.2fr]">
        <VStack gap={4}>
          <Heading level={2} className="font-display text-4xl">How it works</Heading>
          <List listStyle="decimal" density="compact" edge="flush">
            <ListItem label="Tell us what you want to sell and roughly how much." />
            <ListItem label="We send you our current wholesale catalogue and prices on WhatsApp." />
            <ListItem label="Pay and we dispatch nationwide. Mix and match categories to reach your tier." />
          </List>
          <Text as="p" type="supporting" color="secondary">
            Already shopping on the site? Tick “I&apos;m buying to resell” at checkout and we&apos;ll get in touch about tier pricing.
          </Text>
        </VStack>
        <DeviceZone>
          <Card padding={8}>
            <VStack gap={6}>
              <Heading level={2} className="font-display text-3xl">Reseller enquiry</Heading>
              <WholesaleForm />
            </VStack>
          </Card>
        </DeviceZone>
      </section>
    </>
  );
}
