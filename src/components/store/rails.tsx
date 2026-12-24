import { connection } from "next/server";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { Prisma } from "@/generated/prisma/client";
import { getProductsBy, type CardProduct } from "@/lib/catalog";
import { ProductCard } from "./product-card";

const grid = "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4";

export function ProductGrid({ products, priorityCount = 0 }: { products: CardProduct[]; priorityCount?: number }) {
  return (
    <ul className={grid}>
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

export function GridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul className={grid} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <li key={i}>
          <VStack gap={3}>
            <span className="block aspect-[4/5]">
              <Skeleton index={i} radius={4} />
            </span>
            <Skeleton index={i} height={12} width="35%" />
            <Skeleton index={i} height={16} width="70%" />
          </VStack>
        </li>
      ))}
    </ul>
  );
}

/** A row of products from the database, rendered on each request. Wrap in <Suspense>. */
export async function ProductRail({ where, take = 4 }: { where: Prisma.ProductWhereInput; take?: number }) {
  await connection();
  const products = await getProductsBy(where, take);
  if (!products.length) return <Text as="p" color="secondary">New pieces are on the way. Check back soon.</Text>;
  return <ProductGrid products={products} />;
}
