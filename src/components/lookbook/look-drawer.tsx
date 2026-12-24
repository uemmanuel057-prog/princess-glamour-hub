"use client";

import Image from "next/image";
import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, MessageCircle, ShoppingBag } from "lucide-react";
import { useStore, type CartLine } from "@/components/store/store-provider";
import type { Look, LookPin } from "@/lib/looks";
import { naira } from "@/lib/money";
import { compareSizes } from "@/lib/sizes";
import { site } from "@/lib/site";
import { cartWhatsAppMessage, productWhatsAppMessage, whatsappLink } from "@/lib/whatsapp";

export type DrawerState = { look: number; pin: number; view: "item" | "look" };

type Product = NonNullable<LookPin["product"]>;
type Variant = Product["variants"][number];
type Choice = { color: string | null; size: string | null };

const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => Boolean(x)))];
const firstInStock = (vs: Variant[]) => vs.find((v) => v.stock > 0) ?? vs[0] ?? null;
/** Colour starts on one in stock; size is left for the customer to pick whenever there is more than one. */
const defaultChoice = (p: Product): Choice => {
  const v = firstInStock(p.variants);
  const color = v?.color ?? null;
  const sizes = uniq(p.variants.filter((x) => (x.color ?? null) === color).map((x) => x.size));
  return { color, size: sizes.length > 1 ? null : (v?.size ?? null) };
};
/** True when the product comes in sizes and none is chosen yet. */
const needsSize = (p: Product, c: Choice) => c.size === null && p.variants.some((v) => v.size);
const variantFor = (p: Product, c: Choice) => p.variants.find((v) => (v.color ?? null) === c.color && (v.size ?? null) === c.size) ?? null;
const variantText = (c: Choice) => [c.color, c.size ? `Size ${c.size}` : null].filter(Boolean).join(" / ") || null;
const productUrl = (p: Product) => `${site.url}/product/${p.slug}`;

/** The look's pieces, one entry per product (a product pinned twice is listed once). */
const piecesOf = (look: Look) => look.pins.filter((p, i, all) => !p.product || all.findIndex((q) => q.product?.id === p.product?.id) === i);

export function LookDrawer({ looks, state, onChange }: { looks: Look[]; state: DrawerState | null; onChange: (s: DrawerState | null) => void }) {
  const look = state ? looks[state.look] : null;
  const close = () => onChange(null);
  return (
    <Drawer isOpen={Boolean(state)} onOpenChange={(o) => !o && close()} label={look ? `Shop look: ${look.title}` : "Shop the look"} width={440} experimental={{ isFullWidthOnMobile: true }}>
      {state && look && <LookPanel key={look.id} look={look} lookNumber={state.look + 1} state={state} onChange={onChange} onClose={close} />}
    </Drawer>
  );
}

function LookPanel({ look, lookNumber, state, onChange, onClose }: { look: Look; lookNumber: number; state: DrawerState; onChange: (s: DrawerState) => void; onClose: () => void }) {
  const { addToCart, notify, openDrawer } = useStore();
  // One size/colour choice per product, shared by the single-item view and the full-look list.
  const [choices, setChoices] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(look.pins.flatMap((p) => (p.product ? [[p.product.id, defaultChoice(p.product)]] : []))),
  );
  const choose = (p: Product, next: Partial<Choice>) =>
    setChoices((all) => {
      const merged = { ...all[p.id], ...next };
      // A new colour may not come in the chosen size: fall back to the first size it has in stock.
      if (next.color !== undefined && !variantFor(p, merged)) {
        const v = firstInStock(p.variants.filter((x) => (x.color ?? null) === merged.color));
        merged.size = v?.size ?? null;
      }
      return { ...all, [p.id]: merged };
    });

  const lineFor = (p: Product): CartLine | null => {
    const c = choices[p.id];
    const v = variantFor(p, c);
    if (!v || v.stock <= 0) return null;
    return { variantId: v.id, productId: p.id, slug: p.slug, name: p.name, variantLabel: variantText(c), image: p.image, unitPrice: v.price, quantity: 1, maxStock: v.stock };
  };

  const goToBag = () => {
    onClose();
    openDrawer("cart");
  };

  const pin = look.pins.find((p) => p.n === state.pin) ?? look.pins[0];
  const subtitle = `Look ${String(lookNumber).padStart(2, "0")} · ${look.title}`;

  if (state.view === "look") {
    const pieces = piecesOf(look);
    const lines = pieces.flatMap((p) => (p.product ? [lineFor(p.product)] : [])).filter((l): l is CartLine => Boolean(l));
    const total = missingAware(pieces, choices);
    const missing = pieces.filter((p) => p.product && needsSize(p.product, choices[p.product.id])).length;
    const addText =
      missing > 0
        ? `Choose ${missing === 1 ? "a size" : `${missing} sizes`} first`
        : lines.length === pieces.length
          ? "Add the full look to bag"
          : `Add ${lines.length} available pieces to bag`;
    const wa = cartWhatsAppMessage(
      lines.map((l) => ({ name: l.name, variant: l.variantLabel, unitPrice: l.unitPrice, quantity: 1, url: `${site.url}/product/${l.slug}` })),
      { subtotal: lines.reduce((n, l) => n + l.unitPrice, 0), notes: `The full "${look.title}" look from the runway` },
    );
    return (
      <Layout
        header={<DrawerHeader title="Shop the full look" subtitle={subtitle} onOpenChange={(o) => !o && onClose()} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              {pieces.map((p, i) => (
                <VStack key={p.n} gap={3}>
                  {i > 0 && <Divider />}
                  <HStack gap={3} vAlign="start">
                    <CropThumb look={look} crop={p.crop} size={76} />
                    <VStack gap={2}>
                      <VStack gap={0.5}>
                        <Text weight="semibold">{p.n}. {p.product?.name ?? p.label}</Text>
                        {p.product ? <PriceText product={p.product} choice={choices[p.product.id]} /> : <Text type="supporting" color="secondary">Coming soon</Text>}
                      </VStack>
                      {p.product && <Options product={p.product} choice={choices[p.product.id]} onChoose={(c) => choose(p.product!, c)} isCompact />}
                    </VStack>
                  </HStack>
                </VStack>
              ))}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <VStack gap={3}>
              <HStack hAlign="between">
                <Text color="secondary">{missing > 0 ? "Pick a size for each piece" : `${lines.length} of ${pieces.length} pieces available`}</Text>
                <Text weight="semibold" hasTabularNumbers>{naira(total)}</Text>
              </HStack>
              <Button
                label={`Add ${lines.length} pieces to bag`}
                icon={<Icon icon={ShoppingBag} />}
                variant="primary"
                isDisabled={lines.length === 0 || missing > 0}
                onClick={() => {
                  lines.forEach((l) => addToCart(l));
                  notify(`${lines.length} pieces from “${look.title}” added to your bag`);
                  goToBag();
                }}
              >
                {addText}
              </Button>
              <Button label="Order the look on WhatsApp" icon={<Icon icon={MessageCircle} />} variant="secondary" href={whatsappLink(wa)} target="_blank" rel="noopener noreferrer" isDisabled={lines.length === 0} />
              <Button label="Back to the piece" icon={<Icon icon={ArrowLeft} />} variant="ghost" onClick={() => onChange({ ...state, view: "item" })} />
            </VStack>
          </LayoutFooter>
        }
      />
    );
  }

  const product = pin.product;
  const choice = product ? choices[product.id] : null;
  const variant = product && choice ? variantFor(product, choice) : null;
  const line = product ? lineFor(product) : null;
  const isSizeMissing = Boolean(product && choice && needsSize(product, choice));
  const buyText = line ? "Add to bag" : isSizeMissing ? "Choose a size" : "Sold out";

  return (
    <Layout
      header={<DrawerHeader title={product?.name ?? pin.label} subtitle={subtitle} onOpenChange={(o) => !o && onClose()} />}
      content={
        <LayoutContent>
          <VStack gap={4}>
            <HStack gap={2} wrap="wrap" aria-label="Pieces in this look">
              {look.pins.map((p) => (
                <Button
                  key={p.n}
                  label={`Piece ${p.n}: ${p.product?.name ?? p.label}`}
                  size="sm"
                  variant={p.n === pin.n ? "primary" : "secondary"}
                  onClick={() => onChange({ ...state, pin: p.n })}
                >
                  {p.n}
                </Button>
              ))}
            </HStack>
            <CropThumb look={look} crop={pin.crop} size={220} isWide />
            {product && choice ? (
              <VStack gap={4}>
                <PriceText product={product} choice={choice} isLarge />
                <Options product={product} choice={choice} onChoose={(c) => choose(product, c)} />
                {!isSizeMissing && <StockText stock={variant?.stock ?? 0} />}
                <Link href={`/product/${product.slug}`} onClick={onClose}>View full details</Link>
              </VStack>
            ) : (
              <Text color="secondary">This piece is coming soon. Ask us about it on WhatsApp.</Text>
            )}
          </VStack>
        </LayoutContent>
      }
      footer={
        <LayoutFooter hasDivider>
          <VStack gap={2}>
            <Button
              label={line ? `Add ${product!.name} to bag` : buyText}
              icon={<Icon icon={ShoppingBag} />}
              variant="primary"
              isDisabled={!line}
              onClick={() => {
                if (!line) return;
                addToCart(line);
                notify(`${line.name} added to your bag`);
                goToBag();
              }}
            >
              {buyText}
            </Button>
            <Button
              label="Order on WhatsApp"
              icon={<Icon icon={MessageCircle} />}
              variant="secondary"
              target="_blank"
              rel="noopener noreferrer"
              href={whatsappLink(
                product && choice
                  ? productWhatsAppMessage({ name: product.name, variant: variantText(choice), unitPrice: variant?.price ?? product.price, quantity: 1, url: productUrl(product) })
                  : `Hello ${site.name}! I saw “${pin.label}” in the “${look.title}” runway look. Is it available?`,
              )}
            />
            <Button label="Shop full look" variant="ghost" onClick={() => onChange({ ...state, view: "look" })} />
          </VStack>
        </LayoutFooter>
      }
    />
  );
}

function PriceText({ product, choice, isLarge }: { product: Product; choice: Choice; isLarge?: boolean }) {
  const price = variantFor(product, choice)?.price ?? product.price;
  return (
    <HStack gap={2} vAlign="end">
      <Text type={isLarge ? "large" : "body"} weight="semibold" hasTabularNumbers>{naira(price)}</Text>
      {product.compareAt && product.compareAt > price && (
        <Text type="supporting" color="secondary" hasStrikethrough hasTabularNumbers>{naira(product.compareAt)}</Text>
      )}
    </HStack>
  );
}

function StockText({ stock }: { stock: number }) {
  const [variant, label] = stock <= 0 ? (["error", "Sold out in this option"] as const) : stock <= 3 ? (["warning", `Only ${stock} left`] as const) : (["success", "In stock"] as const);
  return <HStack><Badge variant={variant} label={label} /></HStack>;
}

/** Colour and size pickers. Short lists are segmented buttons; longer ones a dropdown. */
function Options({ product, choice, onChoose, isCompact }: { product: Product; choice: Choice; onChoose: (c: Partial<Choice>) => void; isCompact?: boolean }) {
  const colors = uniq(product.variants.map((v) => v.color));
  const sizes = uniq(product.variants.filter((v) => (v.color ?? null) === choice.color).map((v) => v.size)).sort(compareSizes);
  const stockOf = (c: Choice) => variantFor(product, c)?.stock ?? 0;
  const picker = (label: string, values: string[], value: string | null, set: (v: string) => void, stockFor: (v: string) => number) =>
    values.length <= 1 ? (
      values[0] ? <Text type="supporting" color="secondary">{label}: {values[0]}</Text> : null
    ) : values.length <= 5 && !isCompact ? (
      <VStack gap={1.5}>
        <Text type="supporting" weight="medium">{label}</Text>
        <SegmentedControl label={label} value={value ?? ""} onChange={set} size="sm">
          {values.map((v) => <SegmentedControlItem key={v} value={v} label={stockFor(v) > 0 ? v : `${v} (sold out)`} />)}
        </SegmentedControl>
      </VStack>
    ) : (
      <Selector
        label={label}
        size="sm"
        value={value ?? undefined}
        onChange={(v) => v && set(v)}
        placeholder="Choose…"
        options={values.map((v) => ({ value: v, label: stockFor(v) > 0 ? v : `${v} (sold out)` }))}
      />
    );
  return (
    <VStack gap={3}>
      {picker("Colour", colors, choice.color, (color) => onChoose({ color }), (c) => product.variants.filter((v) => v.color === c).reduce((n, v) => n + v.stock, 0))}
      {picker("Size", sizes, choice.size, (size) => onChoose({ size }), (s) => stockOf({ color: choice.color, size: s }))}
    </VStack>
  );
}

/**
 * Thumbnail cut from the runway photo using the pin's crop box ([x, y, w, h] as fractions).
 * The whole box is shown (contain) and centred, so the close-up set in Admin → Lookbook is exactly what customers see.
 */
function CropThumb({ look, crop, size, isWide }: { look: Look; crop: LookPin["crop"]; size: number; isWide?: boolean }) {
  const boxW = isWide ? "100%" : size;
  const [cx, cy, cw, ch] = crop;
  const scale = Math.min(size / (cw * look.width), size / (ch * look.height));
  const w = look.width * scale;
  const h = look.height * scale;
  return (
    <div className="relative shrink-0 overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_40%,#2a220c,#000_75%)]" style={{ width: boxW, height: size }}>
      <Image
        src={look.image}
        alt=""
        width={look.width}
        height={look.height}
        unoptimized
        className="absolute max-w-none"
        style={{ width: w, height: h, top: -cy * h + (size - ch * h) / 2, left: isWide ? `calc(50% - ${(cx + cw / 2) * w}px)` : -cx * w + (size - cw * w) / 2 }}
      />
    </div>
  );
}

/** Price of the whole look: each piece at its chosen option's price, or its base price until a size is picked. */
function missingAware(pieces: LookPin[], choices: Record<string, Choice>) {
  return pieces.reduce((n, p) => (p.product ? n + (variantFor(p.product, choices[p.product.id])?.price ?? p.product.price) : n), 0);
}
