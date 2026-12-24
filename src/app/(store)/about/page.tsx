import type { Metadata } from "next";
import Image from "next/image";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHero } from "@/components/ui/primitives";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Our story",
  description: "Princess Glamour Hub brings accessible luxury fashion to Nigeria and helps young entrepreneurs build fashion businesses.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="Our story" title="Luxury that feels like you">
        {site.tagline}. That&apos;s not just a tagline. It&apos;s how we want every customer to feel when their order arrives.
      </PageHero>
      <section className="container-x grid gap-12 py-16 md:grid-cols-2 md:items-center">
        <span className="relative block aspect-square overflow-hidden rounded-[2rem]">
          <Image src="/brand/silk.jpg" alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          <span className="absolute inset-0 grid place-items-center bg-black/40">
            <Image src="/brand/logo-vertical.png" alt={site.name} width={220} height={220} className="h-auto w-48" />
          </span>
        </span>
        <VStack gap={5}>
          <Text as="p" type="large" color="secondary">
            Princess Glamour Hub was born from a simple idea: looking expensive shouldn&apos;t cost a fortune. From our offices in
            <Text weight="semibold" color="primary"> Bayelsa State</Text> and <Text weight="semibold" color="primary">Aba, Abia State</Text>, we
            handpick clothing, gowns, footwear, bags and accessories that look and feel premium, at prices that work for real life.
          </Text>
          <Text as="p" type="large" color="secondary">
            We dress students heading to lectures, professionals heading to the office, and everyone heading somewhere special. Every
            piece is checked before it leaves us, and we&apos;re always one WhatsApp message away for sizing and styling advice.
          </Text>
          <Text as="p" type="large" color="secondary">
            We also believe in building together. Our reseller programme gives young fashion entrepreneurs access to quality stock at
            tiered wholesale prices, so they can start and grow businesses of their own.
          </Text>
        </VStack>
      </section>
      <section className="container-x pb-8">
        <Grid columns={{ minWidth: 240, max: 3 }} gap={5}>
        {[
          { t: "Accessible luxury", d: "Premium look and feel, priced for real life." },
          { t: "Quality checked", d: "Every item is inspected before dispatch." },
          { t: "Empowering entrepreneurs", d: "Reseller pricing to help you build your own brand." },
        ].map((v) => (
          <Card key={v.t} variant="muted" padding={6}>
            <VStack gap={2}>
              <Text color="accent" aria-hidden>✦</Text>
              <Heading level={2} className="font-display text-3xl">{v.t}</Heading>
              <Text color="secondary">{v.d}</Text>
            </VStack>
          </Card>
        ))}
        </Grid>
      </section>
      <HStack as="section" gap={3} wrap="wrap" className="container-x py-8">
        <Button label="Shop the collection" variant="primary" size="lg" href="/shop" />
        <Button label="Become a reseller" size="lg" href="/wholesale" />
      </HStack>
    </>
  );
}
