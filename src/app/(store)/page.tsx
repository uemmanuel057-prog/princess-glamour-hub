import Image from "next/image";
import NextLink from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { getCategories } from "@/lib/catalog";
import { formatPhone, site, telHref } from "@/lib/site";
import { naira } from "@/lib/money";
import { GridSkeleton, ProductRail } from "@/components/store/rails";
import { Eyebrow, SectionHeading } from "@/components/ui/primitives";
import { DeviceZone } from "@/components/ui/zones";
import { Lookbook, LookbookSkeleton } from "@/components/lookbook/lookbook";

async function Hero() {
  await connection();
  const banner = await db.banner.findFirst({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  return <HeroView banner={banner} />;
}

/**
 * Homepage hero: headline, then the runway lookbook. Copy under the headline and the button
 * come from the first active banner (Admin → Banners) when one is set.
 */
function HeroView({ banner }: { banner: { subtitle: string | null; ctaLabel: string | null; ctaHref: string | null } | null }) {
  return (
    <VStack gap={0} hAlign="center" className="relative text-center">
      <Image src="/brand/logo-vertical.png" alt="" width={240} height={240} priority className="mx-auto h-auto w-20 sm:w-24" />
      <span className="mt-6"><Eyebrow>Shop the Look</Eyebrow></span>
      <h1 className="mt-3 font-display text-[3.1rem] leading-[0.95] sm:text-6xl lg:text-[5.4rem]">
        Stay Glam,
        <br />
        <em className="text-gold">Stay Golden</em>
      </h1>
      <Text as="p" type="large" color="secondary" justify="center" className="mt-5 max-w-xl">
        {banner?.subtitle ?? "Tap a model on the runway to shop every piece they wear, in your size, straight to your bag or WhatsApp."}
      </Text>
      <HStack gap={3} hAlign="center" wrap="wrap" className="mt-7">
        <Button label={banner?.ctaLabel ?? "Shop new arrivals"} variant="primary" size="lg" href={banner?.ctaHref ?? "/shop?sort=new&new=1"} />
        <Button label="Shop all" size="lg" href="/shop" />
      </HStack>
    </VStack>
  );
}

async function CategoryStrip() {
  await connection();
  const cats = (await getCategories()).filter((c) => c._count.products > 0);
  return (
    <nav aria-label="Categories" className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 lg:grid-cols-7">
      {cats.map((c) => (
        <NextLink
          key={c.id}
          href={`/shop?category=${c.slug}`}
          className="group relative flex h-36 w-32 shrink-0 snap-start items-end overflow-hidden rounded-2xl border border-line bg-ink-3 p-3 md:w-auto"
        >
          {c.image && <Image src={c.image} alt="" fill sizes="160px" className="object-cover opacity-55 transition duration-500 group-hover:scale-105 group-hover:opacity-75" />}
          <span className="relative text-sm font-medium leading-tight">{c.name}</span>
        </NextLink>
      ))}
    </nav>
  );
}

async function PromoBand() {
  await connection();
  const promo = await db.promoCode.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } });
  return (
    <section className="bg-gold text-black">
      <HStack gap={6} vAlign="center" hAlign="between" wrap="wrap" className="container-x py-12">
        <VStack gap={2}>
          <Text type="label" color="inherit" weight="bold" className="uppercase tracking-[0.2em]">The Golden Season Sale</Text>
          <Heading level={2} color="inherit" className="font-display text-4xl md:text-5xl">Up to 20% off selected pieces</Heading>
          {promo && (
            <Text as="p" color="inherit">
              Use code <strong className="rounded bg-black px-2 py-0.5 font-mono text-gold">{promo.code}</strong>
              {promo.description ? ` · ${promo.description}` : ""}
            </Text>
          )}
        </VStack>
        <DeviceZone>
          <Button label="Shop the sale" size="lg" href="/sale" />
        </DeviceZone>
      </HStack>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-x-clip border-b border-line bg-black">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#2a220c_0%,#000_60%)]" />
        <div className="container-x relative pt-12 md:pt-16">
          <Suspense fallback={<HeroView banner={null} />}>
            <Hero />
          </Suspense>
        </div>
        <div id="lookbook" className="container-x relative scroll-mt-24 pb-12 pt-8 md:pb-16">
          <Suspense fallback={<LookbookSkeleton />}>
            <Lookbook />
          </Suspense>
        </div>
      </section>

      <section className="container-x py-16">
        <SectionHeading eyebrow="Shop by category" title="Find your golden piece" action={<Button size="sm" label="View all categories" href="/shop">View all</Button>} />
        <Suspense fallback={<span className="block h-36" />}>
          <CategoryStrip />
        </Suspense>
      </section>

      <section className="container-x py-10">
        <SectionHeading eyebrow="Just landed" title="New arrivals" action={<Button size="sm" label="Shop new in" href="/shop?sort=new&new=1" />} />
        <Suspense fallback={<GridSkeleton />}>
          <ProductRail where={{ isNew: true }} />
        </Suspense>
      </section>

      <section className="container-x py-16">
        <SectionHeading eyebrow="Handpicked for you" title="Featured pieces" />
        <Suspense fallback={<GridSkeleton count={8} />}>
          <ProductRail where={{ isFeatured: true }} take={8} />
        </Suspense>
      </section>

      <Suspense fallback={<span className="block h-48 bg-gold" />}>
        <PromoBand />
      </Suspense>

      <section className="container-x py-16">
        <SectionHeading eyebrow="Loved by our customers" title="Best sellers" action={<Button size="sm" label="See all best sellers" href="/shop?sort=best">See all</Button>} />
        <Suspense fallback={<GridSkeleton />}>
          <ProductRail where={{ isBestSeller: true }} />
        </Suspense>
      </section>

      <section className="container-x py-10">
        <DeviceZone>
          <Card padding={0} className="grid overflow-hidden rounded-[2rem] md:grid-cols-2">
            <span className="relative block min-h-72">
              <Image src="/brand/silk.jpg" alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/35">
                <Image src="/brand/logo-vertical.png" alt="" width={180} height={180} className="h-auto w-40" />
              </span>
            </span>
            <VStack gap={5} className="p-8 md:p-14">
              <Text type="label" className="eyebrow !text-gold-deep">Our story</Text>
              <Heading level={2} className="font-display text-4xl md:text-5xl">Glam shouldn&apos;t be out of reach</Heading>
              <Text as="p" color="secondary">
                Princess Glamour Hub started with a simple belief: everyone deserves to look and feel expensive. We handpick quality
                pieces, price them for real life, and help young entrepreneurs build their own fashion businesses with reseller pricing.
              </Text>
              <HStack gap={3} wrap="wrap">
                <Button label="Read our story" variant="primary" href="/about" />
                <Button label="Become a reseller" href="/wholesale" />
              </HStack>
            </VStack>
          </Card>
        </DeviceZone>
      </section>

      <section className="container-x py-16">
        <SectionHeading eyebrow="Locations & delivery" title="From Bayelsa & Aba to your door" />
        <Grid columns={{ minWidth: 240, max: 3 }} gap={5}>
          {site.locations.map((l) => (
            <Card key={l.name} variant="muted" padding={6}>
              <VStack gap={2}>
                <Eyebrow>{l.name}</Eyebrow>
                <Text className="font-display text-2xl">{l.area}</Text>
                <Text type="supporting" color="secondary">Pick-up by appointment · Same-city delivery in 1–2 days</Text>
              </VStack>
            </Card>
          ))}
          <Card variant="muted" padding={6}>
            <VStack gap={2}>
              <Eyebrow>Nationwide</Eyebrow>
              <Text className="font-display text-2xl">All 36 states + FCT</Text>
              <Text type="supporting" color="secondary">Delivery from {naira(250000)} · 1–5 working days</Text>
              <HStack gap={4} wrap="wrap">
                {site.phones.map((p) => <Link key={p} href={telHref(p)}>{formatPhone(p)}</Link>)}
              </HStack>
            </VStack>
          </Card>
        </Grid>
        <span className="mt-6 block">
          <Link href="/locations">Delivery rates & times</Link>
        </span>
      </section>
    </>
  );
}
