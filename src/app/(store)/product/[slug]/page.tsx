import type { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { BreadcrumbItem, Breadcrumbs } from "@astryxdesign/core/Breadcrumbs";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProductBySlug } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { site } from "@/lib/site";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductPurchase } from "@/components/store/product-purchase";
import { GridSkeleton, ProductRail } from "@/components/store/rails";
import { Eyebrow, SectionHeading, Stars } from "@/components/ui/primitives";
import { DeviceZone } from "@/components/ui/zones";
import { ReviewForm } from "./review-form";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) return { title: "Product not found" };
  const p = data.card;
  const description = p.description.slice(0, 160);
  return {
    title: p.name,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: {
      title: `${p.name} | ${site.name}`,
      description,
      url: `/product/${p.slug}`,
      images: p.images.length ? p.images.map((url) => ({ url, alt: p.name })) : [{ url: "/brand/og-image.jpg" }],
    },
  };
}

async function ProductDetail({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) notFound();
  const { card: p, reviews } = data;
  const user = await getCurrentUser();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images.map((i) => `${site.url}${i}`),
    sku: p.variants[0]?.sku,
    brand: { "@type": "Brand", name: site.name },
    category: p.category.name,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "NGN",
      lowPrice: Math.min(...p.variants.map((v) => v.price), p.price) / 100,
      highPrice: Math.max(...p.variants.map((v) => v.price), p.price) / 100,
      offerCount: p.variants.length,
      availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${site.url}/product/${p.slug}`,
      seller: { "@type": "Organization", name: site.name },
    },
    ...(p.rating.count
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.average.toFixed(1), reviewCount: p.rating.count } }
      : {}),
    review: reviews.slice(0, 5).map((r) => ({
      "@type": "Review",
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
      author: { "@type": "Person", name: r.user.name },
      reviewBody: r.body,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="container-x py-8">
        <span className="mb-6 block">
          <Breadcrumbs variant="supporting">
            <BreadcrumbItem href="/">Home</BreadcrumbItem>
            <BreadcrumbItem href={`/shop?category=${p.category.slug}`}>{p.category.name}</BreadcrumbItem>
            <BreadcrumbItem isCurrent>{p.name}</BreadcrumbItem>
          </Breadcrumbs>
        </span>
        <DeviceZone>
          <Card padding={6} className="grid gap-10 md:grid-cols-2 md:p-10">
            <ProductGallery images={p.images} name={p.name} priority />
            <VStack gap={4}>
              <Eyebrow>{p.category.name}</Eyebrow>
              <Heading level={1} className="font-display text-4xl md:text-5xl">{p.name}</Heading>
              {p.rating.count > 0 && (
                <Link href="#reviews" label={`Read ${p.rating.count} reviews`}>
                  <Stars value={p.rating.average} count={p.rating.count} />
                </Link>
              )}
              <Text as="p" color="secondary" className="mb-4">{p.description}</Text>
              <ProductPurchase product={p} stickyBar />
              <Divider />
              <VStack as="ul" gap={2}>
                <li><Text type="supporting" color="secondary">✦ Nationwide delivery in 1–5 working days. <Link href="/delivery">Delivery info</Link></Text></li>
                <li><Text type="supporting" color="secondary">✦ Pay securely with Paystack or Moniepoint, or order on WhatsApp.</Text></li>
                <li><Text type="supporting" color="secondary">✦ Size exchanges within 3 days. <Link href="/returns">Returns policy</Link></Text></li>
              </VStack>
            </VStack>
          </Card>
        </DeviceZone>

        <section id="reviews" className="mt-16 grid gap-10 lg:grid-cols-[1fr_380px]">
          <VStack gap={0}>
            <SectionHeading eyebrow="Reviews" title={p.rating.count ? `${p.rating.average.toFixed(1)} out of 5` : "Be the first to review"} />
            {reviews.length === 0 ? (
              <Text color="secondary">No reviews yet.</Text>
            ) : (
              <List hasDividers edge="flush" density="spacious">
                {reviews.map((r) => (
                  <ListItem
                    key={r.id}
                    align="start"
                    label={
                      <HStack gap={3} vAlign="center" wrap="wrap">
                        <Stars value={r.rating} />
                        {r.title && <Text weight="semibold">{r.title}</Text>}
                      </HStack>
                    }
                    description={
                      <VStack gap={2}>
                        <Text as="p">{r.body}</Text>
                        <HStack gap={2} vAlign="center">
                          <Text type="supporting" color="secondary">{r.user.name}</Text>
                          {r.verified && <Badge variant="success" label="Verified purchase" />}
                        </HStack>
                      </VStack>
                    }
                  />
                ))}
              </List>
            )}
          </VStack>
          <span className="h-fit">
            <Card variant="muted" padding={6}>
              <VStack gap={4}>
                <Heading level={3} className="font-display text-2xl">Write a review</Heading>
                {user ? (
                  <ReviewForm productId={p.id} />
                ) : (
                  <Text as="p" color="secondary">
                    <Link href={`/login?next=/product/${p.slug}%23reviews`}>Sign in</Link> to review this piece. Reviews from customers who bought it are
                    marked as verified.
                  </Text>
                )}
              </VStack>
            </Card>
          </span>
        </section>

        <section className="mt-20">
          <SectionHeading eyebrow="Complete the look" title="You may also like" />
          <Suspense fallback={<GridSkeleton />}>
            <ProductRail where={{ categoryId: data.categoryId, id: { not: p.id } }} />
          </Suspense>
        </section>
      </section>
    </>
  );
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<section className="container-x py-24"><GridSkeleton count={2} /></section>}>
      <ProductDetail params={params} />
    </Suspense>
  );
}
