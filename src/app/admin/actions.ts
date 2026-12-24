"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { confirmPayment } from "@/lib/orders";
import { toKobo } from "@/lib/money";
import { Prisma, type OrderStatus, type StockReason } from "@/generated/prisma/client";
import { moveStock, setStockTo } from "@/lib/stock";
import { EXPENSE_CATEGORIES } from "@/lib/finance";

// Every action re-checks the admin role on the server. Never rely on the UI hiding buttons.

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optNaira = (v: string) => (v ? toKobo(v) : null);

export type FormState = { error?: string; ok?: string };

// ───────────── Orders ─────────────

const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING_PAYMENT: ["CANCELLED"],
  PAID: ["PROCESSING", "DISPATCHED", "CANCELLED"],
  PROCESSING: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["DELIVERED"],
};

export async function setOrderStatus(orderId: string, to: OrderStatus, fd: FormData) {
  const admin = await requireAdmin();
  const note = str(fd, "note").slice(0, 300) || null;
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || !NEXT[order.status]?.includes(to)) return;

  await db.$transaction(async (tx) => {
    // Conditional update: a stale admin tab can't apply a transition twice.
    const moved = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: to } });
    if (moved.count === 0) return;
    // Cancelling a paid order puts its stock back.
    if (to === "CANCELLED" && order.status !== "PENDING_PAYMENT") {
      for (const i of order.items) {
        await moveStock(tx, { variantId: i.variantId, delta: i.quantity, reason: "CANCELLED", orderRef: order.reference, byName: admin.name });
      }
    }
    await tx.orderEvent.create({ data: { orderId, status: to, note } });
  });
  refresh();
}

/** Staff confirm a Moniepoint bank transfer after checking the account. */
export async function confirmTransfer(orderId: string, fd: FormData) {
  const admin = await requireAdmin();
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== "PENDING_PAYMENT") return;
  const amount = str(fd, "amount");
  const txRef = str(fd, "txRef").slice(0, 100) || `manual-${Date.now()}`;
  await confirmPayment({
    provider: "MONIEPOINT_TRANSFER",
    eventKey: `admin:${order.id}`, // one manual confirmation per order
    reference: order.reference,
    amountPaid: amount ? toKobo(amount) : order.total,
    providerRef: txRef,
    payload: { confirmedBy: admin.email, txRef, amount },
    note: `Bank transfer confirmed by ${admin.name}`,
  });
  refresh();
}

export async function updateOrderMeta(orderId: string, fd: FormData) {
  await requireAdmin();
  await db.order.update({
    where: { id: orderId },
    data: {
      trackingInfo: str(fd, "trackingInfo").slice(0, 300) || null,
      adminNote: str(fd, "adminNote").slice(0, 1000) || null,
      needsAttention: fd.get("needsAttention") === "on",
    },
  });
  refresh();
}

// ───────────── Products & variants ─────────────

const productSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(80),
  description: z.string().min(10).max(4000),
  categoryId: z.string().min(1),
  price: z.number().int().positive(),
  compareAt: z.number().int().positive().nullable(),
  costPrice: z.number().int().min(0).nullable(),
  images: z.array(z.string().max(500)).max(12),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean(),
  isNew: z.boolean(),
  isBestSeller: z.boolean(),
});

function readProduct(fd: FormData) {
  return productSchema.safeParse({
    name: str(fd, "name"),
    slug: slugify(str(fd, "slug") || str(fd, "name")),
    description: str(fd, "description"),
    categoryId: str(fd, "categoryId"),
    price: toKobo(str(fd, "price") || "0"),
    compareAt: optNaira(str(fd, "compareAt")),
    costPrice: optNaira(str(fd, "costPrice")),
    images: str(fd, "images").split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
    status: str(fd, "status") || "ACTIVE",
    isFeatured: fd.get("isFeatured") === "on",
    isNew: fd.get("isNew") === "on",
    isBestSeller: fd.get("isBestSeller") === "on",
  });
}

export async function saveProduct(productId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = readProduct(fd);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { error: `${i?.path.join(".")}: ${i?.message}` };
  }
  if (parsed.data.compareAt != null && parsed.data.compareAt <= parsed.data.price) {
    return { error: "“Was” price must be higher than the selling price (or leave it empty)." };
  }
  try {
    if (productId) {
      await db.product.update({ where: { id: productId }, data: parsed.data });
      refresh();
      return { ok: "Saved." };
    }
    const p = await db.product.create({ data: parsed.data });
    // Every product needs at least one variant to be sold.
    await db.variant.create({ data: { productId: p.id, sku: `${p.slug.toUpperCase().slice(0, 20)}-STD`, stock: 0 } });
    redirect(`/admin/products/${p.id}?created=1`);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "That URL slug is already used by another product." };
    throw e;
  }
}

export async function archiveProduct(productId: string) {
  await requireAdmin();
  await db.product.update({ where: { id: productId }, data: { status: "ARCHIVED" } });
  refresh();
}

const variantSchema = z.object({
  sku: z.string().min(2).max(40),
  size: z.string().max(20).nullable(),
  color: z.string().max(40).nullable(),
  price: z.number().int().positive().nullable(),
  stock: z.number().int().min(0).max(100000),
  isActive: z.boolean(),
});

function readVariant(fd: FormData) {
  return variantSchema.safeParse({
    sku: str(fd, "sku").toUpperCase(),
    size: str(fd, "size") || null,
    color: str(fd, "color") || null,
    price: optNaira(str(fd, "price")),
    stock: Number(str(fd, "stock") || "0"),
    isActive: fd.get("isActive") === "on",
  });
}

export async function saveVariant(productId: string, variantId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = readVariant(fd);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the variant." };
  const { stock, ...fields } = parsed.data;
  try {
    await db.$transaction(async (tx) => {
      if (variantId) {
        await tx.variant.update({ where: { id: variantId, productId }, data: fields });
        await setStockTo(tx, variantId, stock, admin.name, "ADJUSTMENT", "Edited on product page");
      } else {
        const v = await tx.variant.create({ data: { ...fields, productId, stock: 0 } });
        await moveStock(tx, { variantId: v.id, delta: stock, reason: "RESTOCK", note: "Opening stock", byName: admin.name });
      }
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "That SKU already exists." };
    throw e;
  }
  refresh();
  return { ok: "Saved." };
}

// ───────────── Stock ─────────────

const STOCK_REASONS = ["RESTOCK", "RETURN", "DAMAGED", "STOCKTAKE", "ADJUSTMENT"] as const;

export type StockState = { error?: string; ok?: string; at?: number };

/** Add or remove units with a reason; every change lands in the stock log. */
export async function adjustStock(variantId: string, _: StockState, fd: FormData): Promise<StockState> {
  const admin = await requireAdmin();
  const qty = Math.floor(Number(str(fd, "qty")));
  const dir = str(fd, "dir") === "remove" ? -1 : 1;
  const reasonRaw = str(fd, "reason");
  const reason: StockReason = (STOCK_REASONS as readonly string[]).includes(reasonRaw)
    ? (reasonRaw as StockReason)
    : dir > 0 ? "RESTOCK" : "ADJUSTMENT";
  if (!Number.isFinite(qty) || qty < 1 || qty > 100000) return { error: "Enter a quantity of 1 or more." };
  const ok = await db.$transaction((tx) =>
    moveStock(tx, { variantId, delta: dir * qty, reason, note: str(fd, "note").slice(0, 200) || null, byName: admin.name }),
  );
  if (!ok) return { error: "Not enough stock to remove that many.", at: Date.now() };
  refresh();
  return { ok: `${dir > 0 ? "Added" : "Removed"} ${qty}.`, at: Date.now() };
}

/** One-tap +1 / −1 from the inventory list. */
export async function nudgeStock(variantId: string, delta: 1 | -1) {
  const admin = await requireAdmin();
  if (delta !== 1 && delta !== -1) return;
  await db.$transaction((tx) => moveStock(tx, { variantId, delta, reason: delta > 0 ? "RESTOCK" : "ADJUSTMENT", note: "Quick ±1", byName: admin.name }));
  refresh();
}

/** Stock-take: set the exact count you physically have; the difference is logged. */
export async function setStock(variantId: string, fd: FormData) {
  const admin = await requireAdmin();
  const n = Math.floor(Number(str(fd, "stock")));
  if (!Number.isFinite(n) || n < 0 || n > 100000) return;
  await db.$transaction((tx) => setStockTo(tx, variantId, n, admin.name));
  refresh();
}

// ───────────── Expenses ─────────────

export async function addExpense(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const amount = toKobo(str(fd, "amount") || "0");
  const date = new Date(str(fd, "date") || Date.now());
  const category = EXPENSE_CATEGORIES.includes(str(fd, "category")) ? str(fd, "category") : "Other";
  if (!(amount > 0) || amount > 10_000_000_00) return { error: "Enter an amount." };
  if (Number.isNaN(date.getTime())) return { error: "Enter a valid date." };
  await db.expense.create({ data: { amount, date, category, note: str(fd, "note").slice(0, 200) || null, byName: admin.name } });
  refresh();
  return { ok: "Expense recorded." };
}

export async function deleteExpense(id: string) {
  await requireAdmin();
  await db.expense.deleteMany({ where: { id } });
  refresh();
}

// ───────────── Categories, banners, promos, wholesale ─────────────

export async function saveCategory(categoryId: string | null, fd: FormData) {
  await requireAdmin();
  const name = str(fd, "name").slice(0, 60);
  if (name.length < 2) return;
  const data = {
    name,
    slug: slugify(str(fd, "slug") || name),
    description: str(fd, "description").slice(0, 300) || null,
    image: str(fd, "image").slice(0, 500) || null,
    sortOrder: Number(str(fd, "sortOrder") || "0") || 0,
  };
  if (categoryId) await db.category.update({ where: { id: categoryId }, data });
  else await db.category.create({ data });
  refresh();
}

export async function saveBanner(bannerId: string | null, fd: FormData) {
  await requireAdmin();
  const title = str(fd, "title").slice(0, 120);
  if (title.length < 2) return;
  const data = {
    title,
    eyebrow: str(fd, "eyebrow").slice(0, 60) || null,
    subtitle: str(fd, "subtitle").slice(0, 300) || null,
    image: str(fd, "image").slice(0, 500) || null,
    ctaLabel: str(fd, "ctaLabel").slice(0, 40) || null,
    ctaHref: str(fd, "ctaHref").slice(0, 200) || null,
    isActive: fd.get("isActive") === "on",
    sortOrder: Number(str(fd, "sortOrder") || "0") || 0,
  };
  if (bannerId) await db.banner.update({ where: { id: bannerId }, data });
  else await db.banner.create({ data });
  refresh();
}

export async function deleteBanner(bannerId: string) {
  await requireAdmin();
  await db.banner.delete({ where: { id: bannerId } });
  refresh();
}

export async function savePromo(promoId: string | null, fd: FormData) {
  await requireAdmin();
  const code = str(fd, "code").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 32);
  const type = str(fd, "type") === "FIXED" ? "FIXED" : "PERCENT";
  const rawValue = Number(str(fd, "value"));
  if (!code || !Number.isFinite(rawValue) || rawValue <= 0) return;
  const date = (k: string) => (str(fd, k) ? new Date(str(fd, k)) : null);
  const data = {
    code,
    type: type as "FIXED" | "PERCENT",
    value: type === "FIXED" ? toKobo(rawValue) : Math.min(100, Math.round(rawValue)),
    description: str(fd, "description").slice(0, 200) || null,
    minSubtotal: toKobo(str(fd, "minSubtotal") || "0"),
    maxUses: str(fd, "maxUses") ? Math.max(1, Number(str(fd, "maxUses"))) : null,
    startsAt: date("startsAt"),
    endsAt: date("endsAt"),
    isActive: fd.get("isActive") === "on",
  };
  if (promoId) await db.promoCode.update({ where: { id: promoId }, data });
  else await db.promoCode.create({ data }).catch(() => null); // duplicate code: ignore
  refresh();
}

export async function toggleInquiry(id: string) {
  await requireAdmin();
  const i = await db.wholesaleInquiry.findUnique({ where: { id } });
  if (i) await db.wholesaleInquiry.update({ where: { id }, data: { handled: !i.handled } });
  refresh();
}
