import "server-only";
import { compareSizes } from "@/lib/sizes";
import { db } from "./db";
import type { Prisma } from "@/generated/prisma/client";

export type CardVariant = { id: string; size: string | null; color: string | null; price: number; stock: number; sku: string };

export type CardProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: { slug: string; name: string };
  price: number;
  compareAt: number | null;
  images: string[];
  isNew: boolean;
  isBestSeller: boolean;
  inStock: boolean;
  rating: { average: number; count: number };
  variants: CardVariant[];
};

const cardInclude = {
  category: { select: { slug: true, name: true } },
  variants: { where: { isActive: true }, orderBy: { sku: "asc" } },
  reviews: { where: { isVisible: true }, select: { rating: true } },
} satisfies Prisma.ProductInclude;

type ProductWithCard = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export function toCard(p: ProductWithCard): CardProduct {
  const ratings = p.reviews.map((r) => r.rating);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    category: p.category,
    price: p.price,
    compareAt: p.compareAt,
    images: p.images,
    isNew: p.isNew,
    isBestSeller: p.isBestSeller,
    inStock: p.variants.some((v) => v.stock > 0),
    rating: {
      average: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
      count: ratings.length,
    },
    variants: p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, price: v.price ?? p.price, stock: v.stock, sku: v.sku })),
  };
}

export type ShopFilters = {
  q?: string;
  category?: string;
  min?: number; // naira
  max?: number; // naira
  sizes?: string[];
  colors?: string[];
  inStock?: boolean;
  sale?: boolean;
  isNew?: boolean;
  sort?: "featured" | "new" | "price-asc" | "price-desc" | "best";
};

export async function getProducts(f: ShopFilters, take = 60) {
  const variantFilter: Prisma.VariantWhereInput = { isActive: true };
  if (f.sizes?.length) variantFilter.size = { in: f.sizes };
  if (f.colors?.length) variantFilter.color = { in: f.colors };
  if (f.inStock) variantFilter.stock = { gt: 0 };
  const needsVariant = Boolean(f.sizes?.length || f.colors?.length || f.inStock);

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    ...(f.category ? { category: { slug: f.category } } : {}),
    ...(f.q
      ? {
          OR: [
            { name: { contains: f.q, mode: "insensitive" } },
            { description: { contains: f.q, mode: "insensitive" } },
            { category: { name: { contains: f.q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(f.min != null || f.max != null
      ? { price: { ...(f.min != null ? { gte: f.min * 100 } : {}), ...(f.max != null ? { lte: f.max * 100 } : {}) } }
      : {}),
    ...(f.sale ? { compareAt: { not: null } } : {}),
    ...(f.isNew ? { isNew: true } : {}),
    ...(needsVariant ? { variants: { some: variantFilter } } : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    f.sort === "new"
      ? [{ createdAt: "desc" }]
      : f.sort === "price-asc"
        ? [{ price: "asc" }]
        : f.sort === "price-desc"
          ? [{ price: "desc" }]
          : f.sort === "best"
            ? [{ isBestSeller: "desc" }, { createdAt: "desc" }]
            : [{ isFeatured: "desc" }, { isNew: "desc" }, { createdAt: "desc" }];

  const rows = await db.product.findMany({ where, orderBy, take, include: cardInclude });
  return rows.map(toCard);
}

export async function getProductsBy(where: Prisma.ProductWhereInput, take = 8) {
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", ...where },
    orderBy: [{ createdAt: "desc" }],
    take,
    include: cardInclude,
  });
  return rows.map(toCard);
}

export async function getProductBySlug(slug: string) {
  const p = await db.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      ...cardInclude,
      reviews: {
        where: { isVisible: true },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!p) return null;
  return { card: toCard(p), reviews: p.reviews, categoryId: p.categoryId };
}

export async function getCategories() {
  return db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
  });
}

/** Sizes and colours available in the (optionally category-filtered) catalogue, for the filter panel. */
export async function getFacets(categorySlug?: string) {
  const variants = await db.variant.findMany({
    where: { isActive: true, product: { status: "ACTIVE", ...(categorySlug ? { category: { slug: categorySlug } } : {}) } },
    select: { size: true, color: true },
  });
  const sizes = [...new Set(variants.map((v) => v.size).filter((s): s is string => Boolean(s)))].sort(compareSizes);
  const colors = [...new Set(variants.map((v) => v.color).filter((c): c is string => Boolean(c)))].sort();
  return { sizes, colors };
}
