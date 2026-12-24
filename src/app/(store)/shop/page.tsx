import type { Metadata } from "next";
import { Suspense } from "react";
import { getCategories, getFacets, getProducts, type ShopFilters as Filters } from "@/lib/catalog";
import { GridSkeleton, ProductGrid } from "@/components/store/rails";
import { DesktopSort, ShopFilters } from "@/components/store/shop-filters";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { PageHero } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Shop the collection",
  description: "Shop luxury clothing, gowns, joggers, hoodies, sneakers, handbags, watches, rings and accessories. Nationwide delivery across Nigeria.",
  alternates: { canonical: "/shop" },
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function parseFilters(sp: SP): Filters {
  const num = (k: string) => {
    const n = Number(one(sp[k]));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const list = (k: string) => one(sp[k])?.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20);
  const sort = one(sp.sort);
  return {
    q: one(sp.q)?.trim().slice(0, 80) || undefined,
    category: one(sp.category) || undefined,
    min: num("min"),
    max: num("max"),
    sizes: list("size"),
    colors: list("color"),
    inStock: one(sp.instock) === "1",
    sale: one(sp.sale) === "1",
    isNew: one(sp.new) === "1",
    sort: (["featured", "new", "price-asc", "price-desc", "best"] as const).find((s) => s === sort) ?? "featured",
  };
}

async function Results({ searchParams }: { searchParams: Promise<SP> }) {
  const f = parseFilters(await searchParams);
  const [products, categories, facets] = await Promise.all([getProducts(f), getCategories(), getFacets(f.category)]);
  const current = categories.find((c) => c.slug === f.category);

  const heading = f.q ? `Results for “${f.q}”` : f.isNew ? "New arrivals" : f.sale ? "On sale" : current?.name ?? "Shop the collection";

  return (
    <>
      <PageHero eyebrow="Princess Glamour Hub" title={heading}>
        {current?.description ?? "Clothing, gowns, footwear, bags, watches and accessories, handpicked for quality."}
      </PageHero>
      <section className="container-x grid gap-10 py-10 lg:grid-cols-[240px_1fr]">
        <ShopFilters categories={categories.map((c) => ({ slug: c.slug, name: c.name, count: c._count.products }))} sizes={facets.sizes} colors={facets.colors} />
        <section aria-label="Products">
          <HStack hAlign="between" vAlign="center" gap={4} className="mb-6">
            <Text color="secondary">{products.length} {products.length === 1 ? "piece" : "pieces"}</Text>
            <DesktopSort />
          </HStack>
          {products.length ? (
            <ProductGrid products={products} priorityCount={4} />
          ) : (
            <EmptyState title="Nothing matches those filters yet" description="Try removing a filter, or ask us on WhatsApp: we restock often." />
          )}
        </section>
      </section>
    </>
  );
}

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <Suspense
      fallback={
        <section className="container-x py-24">
          <GridSkeleton count={8} />
        </section>
      }
    >
      <Results searchParams={searchParams} />
    </Suspense>
  );
}
