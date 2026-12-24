"use client";

import { compareSizes } from "@/lib/sizes";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CardProduct } from "@/lib/catalog";
import { naira } from "@/lib/money";
import { site } from "@/lib/site";
import { productWhatsAppMessage, whatsappLink } from "@/lib/whatsapp";
import { useStore } from "./store-provider";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { Price, WhatsAppIcon } from "@/components/ui/primitives";
import { SizeGuideButton } from "./size-guide";

/** Variant picker, quantity, Add to bag, wishlist and Order on WhatsApp. Used on product pages and quick view. */
export function ProductPurchase({ product, onAdded, stickyBar = false }: { product: CardProduct; onAdded?: () => void; stickyBar?: boolean }) {
  const { addToCart, toggleWish, isWished, openDrawer, notify } = useStore();
  const colors = useMemo(() => [...new Set(product.variants.map((v) => v.color).filter(Boolean))] as string[], [product.variants]);
  const sizes = useMemo(() => ([...new Set(product.variants.map((v) => v.size).filter(Boolean))] as string[]).sort(compareSizes), [product.variants]);

  const firstInStock = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [color, setColor] = useState<string | null>(firstInStock?.color ?? null);
  const [size, setSize] = useState<string | null>(sizes.length > 1 ? null : (firstInStock?.size ?? null));
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLFieldSetElement>(null);
  const buyRef = useRef<HTMLSpanElement>(null);
  const [showBar, setShowBar] = useState(false);
  // Lets the floating WhatsApp button move up out of the bar's way.
  useEffect(() => {
    if (showBar) document.documentElement.dataset.stickybar = "";
    else delete document.documentElement.dataset.stickybar;
  }, [showBar]);

  // On phones, show a slim "Add to bag" bar once the main button has scrolled out of view.
  useEffect(() => {
    if (!stickyBar) return;
    const check = () => setShowBar((buyRef.current?.getBoundingClientRect().bottom ?? 1) < 0);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      window.removeEventListener("scroll", check);
      delete document.documentElement.dataset.stickybar;
    };
  }, [stickyBar]);

  const variant = product.variants.find((v) => (v.color ?? null) === color && (v.size ?? null) === size) ?? null;
  const stockFor = (c: string | null, s: string | null) =>
    product.variants.find((v) => (v.color ?? null) === c && (v.size ?? null) === s)?.stock ?? 0;

  const price = variant?.price ?? product.price;
  const variantText = [color, size ? `Size ${size}` : null].filter(Boolean).join(" / ") || null;
  const url = `${site.url}/product/${product.slug}`;

  function fail(msg: string) {
    setError(msg);
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function add() {
    if (sizes.length && !size) return fail("Please choose a size.");
    if (!variant) return fail("Please choose your options.");
    if (variant.stock <= 0) return fail("This option is sold out.");
    setError(null);
    addToCart({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      variantLabel: variantText,
      image: product.images[0] ?? null,
      unitPrice: variant.price,
      quantity: qty,
      maxStock: variant.stock,
    });
    notify(`${product.name} added to your bag`);
    onAdded?.();
    openDrawer("cart");
  }

  const waText = productWhatsAppMessage({ name: product.name, variant: variantText, unitPrice: price, quantity: qty, url });
  const maxQty = Math.max(1, Math.min(variant?.stock ?? 1, 10));

  const wished = isWished(product.id);
  const stockBadge = variant ? (
    variant.stock > 0 ? (
      variant.stock <= 3 ? <Badge variant="warning" label={`Only ${variant.stock} left`} /> : <Badge variant="success" label="In stock" />
    ) : (
      <Badge variant="error" label="Sold out" />
    )
  ) : product.inStock ? (
    <Text type="supporting" color="secondary">Choose your options</Text>
  ) : (
    <Badge variant="error" label="Sold out" />
  );

  return (
    <VStack ref={rootRef} as="fieldset" gap={6}>
      <legend className="sr-only">Options for {product.name}</legend>
      <Price price={price} compareAt={product.compareAt} size="2xl" />

      {colors.length > 0 && (
        <VStack gap={2} role="group" aria-label="Colour">
          <Text type="label">
            Colour: <Text color="secondary">{color ?? "Choose"}</Text>
          </Text>
          <HStack gap={2} wrap="wrap">
            {colors.map((c) => {
              const anyStock = product.variants.some((v) => v.color === c && v.stock > 0);
              return (
                <ToggleButton
                  key={c}
                  size="sm"
                  label={anyStock ? c : `${c} (sold out)`}
                  isPressed={color === c}
                  onPressedChange={() => { setColor(c); setError(null); }}
                >
                  {c}
                </ToggleButton>
              );
            })}
          </HStack>
        </VStack>
      )}

      {sizes.length > 0 && (
        <VStack gap={2} role="group" aria-label="Size">
          <HStack hAlign="between" vAlign="center">
            <Text type="label">
              Size: <Text color="secondary">{size ?? "Choose"}</Text>
            </Text>
            <SizeGuideButton category={product.category.slug} />
          </HStack>
          <HStack gap={2} wrap="wrap">
            {sizes.map((s) => {
              const stock = stockFor(color, s);
              return (
                <ToggleButton
                  key={s}
                  size="sm"
                  label={stock > 0 ? `Size ${s}` : `Size ${s}, sold out`}
                  isDisabled={stock <= 0}
                  isPressed={size === s}
                  onPressedChange={() => { setSize(s); setError(null); setQty(1); }}
                >
                  {s}
                </ToggleButton>
              );
            })}
          </HStack>
        </VStack>
      )}

      <HStack gap={4} vAlign="center" wrap="wrap">
        <HStack gap={2} vAlign="center">
          <IconButton label="Decrease quantity" icon={<Icon icon={Minus} />} onClick={() => setQty((q) => Math.max(1, q - 1))} isDisabled={qty <= 1} />
          <Text weight="semibold" hasTabularNumbers aria-live="polite">{qty}</Text>
          <IconButton label="Increase quantity" icon={<Icon icon={Plus} />} onClick={() => setQty((q) => Math.min(maxQty, q + 1))} isDisabled={qty >= maxQty} />
        </HStack>
        {stockBadge}
      </HStack>

      {error && (
        <Text color="accent" weight="semibold" role="alert">
          {error}
        </Text>
      )}

      <VStack gap={3}>
        <HStack gap={3} vAlign="center">
          <span ref={buyRef} className="flex-1">
            <Button
              label={product.inStock ? `Add to bag, ${naira(price * qty)}` : "Sold out"}
              variant="primary"
              size="lg"
              width="100%"
              icon={<Icon icon={ShoppingBag} />}
              isDisabled={!product.inStock}
              onClick={add}
            >
              {product.inStock ? `Add to bag · ${naira(price * qty)}` : "Sold out"}
            </Button>
          </span>
          <ToggleButton
            size="lg"
            isIconOnly
            label={wished ? "Remove from wishlist" : "Save to wishlist"}
            icon={<Icon icon={Heart} />}
            isPressed={wished}
            onPressedChange={() => toggleWish({ productId: product.id, slug: product.slug, name: product.name, image: product.images[0] ?? null, price: product.price })}
          />
        </HStack>
        <Button
          label="Order on WhatsApp"
          size="lg"
          width="100%"
          icon={<WhatsAppIcon className="h-4 w-4" />}
          href={whatsappLink(waText)}
          target="_blank"
          rel="noopener noreferrer"
        />
      </VStack>

      {stickyBar && showBar && (
        <HStack
          gap={3}
          vAlign="center"
          className="animate-slide-up fixed inset-x-0 bottom-[var(--tabbar-h)] z-30 border-t border-line bg-black/90 px-4 py-3 backdrop-blur-xl lg:hidden"
        >
          <VStack gap={0.5} className="min-w-0 flex-1">
            <Text weight="medium" maxLines={1}>{product.name}</Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {variantText ?? "Choose your options"} · {naira(price)}
            </Text>
          </VStack>
          <Button label={product.inStock ? "Add to bag" : "Sold out"} variant="primary" size="sm" isDisabled={!product.inStock} onClick={add} />
        </HStack>
      )}
    </VStack>
  );
}
