import "server-only";
import { db } from "./db";
import type { PromoCode } from "@/generated/prisma/client";

export type CartInput = { variantId: string; quantity: number }[];

export type QuoteLine = {
  variantId: string;
  productId: string;
  productName: string;
  slug: string;
  variantLabel: string | null;
  sku: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  stock: number;
  lineTotal: number;
};

export type Quote = {
  lines: QuoteLine[];
  problems: string[];
  subtotal: number;
  discount: number;
  promo: { code: string; description: string | null } | null;
  promoError: string | null;
  shipping: { fee: number; zone: string; etaDays: string } | null;
  total: number;
};

export function variantLabel(v: { size: string | null; color: string | null }) {
  const parts = [v.color, v.size ? `Size ${v.size}` : null].filter(Boolean);
  return parts.length ? parts.join(" / ") : null;
}

export function promoIsUsable(p: PromoCode, subtotal: number, now = new Date()): string | null {
  if (!p.isActive) return "This promo code is no longer active.";
  if (p.startsAt && p.startsAt > now) return "This promo code is not active yet.";
  if (p.endsAt && p.endsAt < now) return "This promo code has expired.";
  if (p.maxUses != null && p.usedCount >= p.maxUses) return "This promo code has been fully used.";
  if (subtotal < p.minSubtotal) return `Spend at least ₦${(p.minSubtotal / 100).toLocaleString()} to use this code.`;
  return null;
}

export function promoDiscount(p: PromoCode, subtotal: number) {
  const raw = p.type === "PERCENT" ? Math.floor((subtotal * Math.min(p.value, 100)) / 100) : p.value;
  return Math.min(raw, subtotal);
}

export async function shippingForState(state: string | null | undefined) {
  if (!state) return null;
  const zones = await db.shippingZone.findMany({ orderBy: { sortOrder: "asc" } });
  const zone = zones.find((z) => z.states.includes(state)) ?? zones.find((z) => z.states.includes("*"));
  return zone ? { fee: zone.fee, zone: zone.name, etaDays: zone.etaDays } : null;
}

/**
 * Prices a cart using ONLY database prices and stock. Client-sent prices are never used.
 * This is the single source of truth for checkout totals and payment amounts.
 */
export async function quoteCart(input: CartInput, opts: { promoCode?: string | null; state?: string | null }): Promise<Quote> {
  // Merge duplicate variants and clamp quantities.
  const wanted = new Map<string, number>();
  for (const i of input) {
    const q = Math.max(0, Math.min(99, Math.floor(i.quantity)));
    if (q > 0) wanted.set(i.variantId, (wanted.get(i.variantId) ?? 0) + q);
  }

  const variants = await db.variant.findMany({
    where: { id: { in: [...wanted.keys()] } },
    include: { product: { select: { id: true, name: true, slug: true, price: true, images: true, status: true } } },
  });

  const problems: string[] = [];
  const lines: QuoteLine[] = [];

  for (const [variantId, quantity] of wanted) {
    const v = variants.find((x) => x.id === variantId);
    if (!v || !v.isActive || v.product.status !== "ACTIVE") {
      problems.push("An item in your bag is no longer available and was left out.");
      continue;
    }
    if (v.stock <= 0) {
      problems.push(`${v.product.name} is sold out.`);
      continue;
    }
    const qty = Math.min(quantity, v.stock);
    if (qty < quantity) problems.push(`Only ${v.stock} left of ${v.product.name}; quantity reduced.`);
    const unitPrice = v.price ?? v.product.price;
    lines.push({
      variantId: v.id,
      productId: v.product.id,
      productName: v.product.name,
      slug: v.product.slug,
      variantLabel: variantLabel(v),
      sku: v.sku,
      image: v.product.images[0] ?? null,
      unitPrice,
      quantity: qty,
      stock: v.stock,
      lineTotal: unitPrice * qty,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  let discount = 0;
  let promo: Quote["promo"] = null;
  let promoError: string | null = null;
  const code = opts.promoCode?.trim().toUpperCase();
  if (code) {
    const p = await db.promoCode.findUnique({ where: { code } });
    if (!p) promoError = "That promo code doesn't exist.";
    else {
      promoError = promoIsUsable(p, subtotal);
      if (!promoError) {
        discount = promoDiscount(p, subtotal);
        promo = { code: p.code, description: p.description };
      }
    }
  }

  const shipping = lines.length ? await shippingForState(opts.state) : null;
  const total = Math.max(0, subtotal - discount) + (shipping?.fee ?? 0);

  return { lines, problems, subtotal, discount, promo, promoError, shipping, total };
}
