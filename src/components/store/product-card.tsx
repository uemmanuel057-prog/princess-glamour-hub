"use client";

import NextLink from "next/link";
import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Eye, Heart, X } from "lucide-react";
import type { CardProduct } from "@/lib/catalog";
import { useStore } from "./store-provider";
import {
  Eyebrow,
  Price,
  ProductImage,
  SaleBadge,
  Stars,
} from "@/components/ui/primitives";
import { DeviceZone } from "@/components/ui/zones";
import { ProductPurchase } from "./product-purchase";
import { ProductGallery } from "./product-gallery";

export function ProductCard({
  product,
  priority,
}: {
  product: CardProduct;
  priority?: boolean;
}) {
  const { toggleWish, isWished } = useStore();
  const [quick, setQuick] = useState(false);
  const wished = isWished(product.id);

  return (
    <DeviceZone>
      <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-paper text-fg">
        <span className="relative block aspect-[4/5] overflow-hidden bg-sunk">
          <NextLink
            href={`/product/${product.slug}`}
            aria-label={product.name}
            className="absolute inset-0"
          >
            <ProductImage
              src={product.images[0]}
              alt={product.name}
              priority={priority}
              className="transition duration-500 group-hover:scale-[1.04]"
            />
          </NextLink>
          <VStack
            gap={1.5}
            hAlign="start"
            className="pointer-events-none absolute left-3 top-3"
          >
            {!product.inStock && <Badge label="Sold out" />}
            {product.inStock && product.isNew && (
              <Badge variant="yellow" label="New" />
            )}
            <SaleBadge price={product.price} compareAt={product.compareAt} />
          </VStack>
          <span className="absolute right-3 top-3">
            <ToggleButton
              isIconOnly
              size="sm"
              elevation="low"
              label={
                wished
                  ? `Remove ${product.name} from wishlist`
                  : `Save ${product.name} to wishlist`
              }
              icon={<Icon icon={Heart} />}
              isPressed={wished}
              onPressedChange={() =>
                toggleWish({
                  productId: product.id,
                  slug: product.slug,
                  name: product.name,
                  image: product.images[0] ?? null,
                  price: product.price,
                })
              }
            />
          </span>
          <span className="absolute inset-x-3 bottom-3 transition md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-within:translate-y-0 md:focus-within:opacity-100">
            <Button
              label={`Quick view: ${product.name}`}
              size="sm"
              width="100%"
              elevation="med"
              icon={<Icon icon={Eye} />}
              onClick={() => setQuick(true)}
            >
              Quick view
            </Button>
          </span>
        </span>
        <VStack gap={1} padding={4} className="flex-1">
          <Text
            type="supporting"
            color="secondary"
            className="uppercase tracking-[0.16em]"
          >
            {product.category.name}
          </Text>
          <Heading
            level={3}
            className="font-sans text-[0.98rem] font-medium leading-snug"
          >
            <Link href={`/product/${product.slug}`} color="inherit">
              {product.name}
            </Link>
          </Heading>
          {product.rating.count > 0 && (
            <Stars
              value={product.rating.average}
              count={product.rating.count}
            />
          )}
          <span className="mt-auto pt-1">
            <Price price={product.price} compareAt={product.compareAt} />
          </span>
        </VStack>

        {quick && (
          <Dialog isOpen onOpenChange={setQuick} width={960} maxHeight="92dvh">
            <VStack gap={4}>
              <HStack hAlign="between" vAlign="center">
                <Text type="label" color="secondary">
                  Quick view
                </Text>
                <IconButton
                  variant="ghost"
                  label="Close"
                  icon={<Icon icon={X} />}
                  onClick={() => setQuick(false)}
                />
              </HStack>
              <Grid columns={{ minWidth: 300, max: 2 }} gap={8}>
                <ProductGallery images={product.images} name={product.name} />
                <VStack gap={3}>
                  <Eyebrow>{product.category.name}</Eyebrow>
                  <Heading
                    level={2}
                    className="font-display text-3xl md:text-4xl"
                  >
                    {product.name}
                  </Heading>
                  <Text as="p" color="secondary">
                    {product.description}
                  </Text>
                  <ProductPurchase
                    product={product}
                    onAdded={() => setQuick(false)}
                  />
                  <Link href={`/product/${product.slug}`}>
                    See full details & reviews
                  </Link>
                </VStack>
              </Grid>
            </VStack>
          </Dialog>
        )}
      </article>
    </DeviceZone>
  );
}
