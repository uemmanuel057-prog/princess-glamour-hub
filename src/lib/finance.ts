import "server-only";
import { db } from "./db";

export const EXPENSE_CATEGORIES = [
  "Stock purchase",
  "Delivery & logistics",
  "Rent & utilities",
  "Salaries",
  "Marketing & ads",
  "Packaging",
  "Bank & payment fees",
  "Other",
];

// Nigeria is UTC+1 all year (no daylight saving), so days are bucketed in Lagos time.
const LAGOS_OFFSET = 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
export const lagosDay = (d: Date) => new Date(d.getTime() + LAGOS_OFFSET).toISOString().slice(0, 10);
const startOfLagosDay = (key: string) => new Date(new Date(`${key}T00:00:00Z`).getTime() - LAGOS_OFFSET);

export const PERIODS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "month", label: "This month" },
  { key: "lastmonth", label: "Last month" },
  { key: "90d", label: "90 days" },
  { key: "365d", label: "12 months" },
] as const;

export type Range = { from: Date; to: Date; label: string; key: string };

/** Resolve ?period= or ?from=&to= (YYYY-MM-DD, Lagos days, inclusive) into [from, to). */
export function resolveRange(sp: { period?: string; from?: string; to?: string }, now = new Date()): Range {
  const today = lagosDay(now);
  const tomorrow = new Date(startOfLagosDay(today).getTime() + DAY);
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (sp.from && sp.to && iso.test(sp.from) && iso.test(sp.to) && sp.from <= sp.to) {
    return { from: startOfLagosDay(sp.from), to: new Date(startOfLagosDay(sp.to).getTime() + DAY), label: `${sp.from} → ${sp.to}`, key: "custom" };
  }
  const back = (days: number) => new Date(startOfLagosDay(today).getTime() - (days - 1) * DAY);
  const [y, m] = today.split("-").map(Number);
  const monthStart = (yy: number, mm: number) => startOfLagosDay(`${yy}-${String(mm).padStart(2, "0")}-01`);
  switch (sp.period) {
    case "today": return { from: back(1), to: tomorrow, label: "Today", key: "today" };
    case "7d": return { from: back(7), to: tomorrow, label: "Last 7 days", key: "7d" };
    case "month": return { from: monthStart(y, m), to: tomorrow, label: "This month", key: "month" };
    case "lastmonth": {
      const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
      return { from: monthStart(py, pm), to: monthStart(y, m), label: "Last month", key: "lastmonth" };
    }
    case "90d": return { from: back(90), to: tomorrow, label: "Last 90 days", key: "90d" };
    case "365d": return { from: back(365), to: tomorrow, label: "Last 12 months", key: "365d" };
    default: return { from: back(30), to: tomorrow, label: "Last 30 days", key: "30d" };
  }
}

export type FinanceReport = Awaited<ReturnType<typeof financeReport>>;

/**
 * Everything the Finances page shows for a period. "Sales" are orders whose payment was confirmed
 * in the period (paidAt), the moment money actually arrived. Orders cancelled after payment are
 * shown separately as refunds owed and left out of sales and profit.
 */
export async function financeReport(range: Range) {
  const [paid, pending, expenses, variants] = await Promise.all([
    db.order.findMany({
      where: { paidAt: { gte: range.from, lt: range.to } },
      select: {
        id: true, reference: true, paidAt: true, status: true, total: true, subtotal: true, discount: true, shippingFee: true,
        paymentMethod: true, state: true, isReseller: true,
        items: { select: { productId: true, productName: true, unitPrice: true, unitCost: true, quantity: true } },
      },
    }),
    db.order.aggregate({ _sum: { total: true }, _count: true, where: { status: "PENDING_PAYMENT", createdAt: { gte: range.from, lt: range.to } } }),
    db.expense.findMany({ where: { date: { gte: range.from, lt: range.to } }, orderBy: { date: "desc" } }),
    db.variant.findMany({
      where: { stock: { gt: 0 }, product: { status: { not: "ARCHIVED" } } },
      select: { stock: true, price: true, product: { select: { price: true, costPrice: true } } },
    }),
  ]);

  const kept = paid.filter((o) => o.status !== "CANCELLED");
  const refunded = paid.filter((o) => o.status === "CANCELLED");
  const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0);

  const grossSales = sum(kept, (o) => o.total);
  const productSales = sum(kept, (o) => o.subtotal - o.discount);
  const deliveryFees = sum(kept, (o) => o.shippingFee);
  const discounts = sum(kept, (o) => o.discount);
  const items = kept.flatMap((o) => o.items);
  const unitsSold = sum(items, (i) => i.quantity);
  const cogs = sum(items, (i) => (i.unitCost ?? 0) * i.quantity);
  const linesWithoutCost = items.filter((i) => i.unitCost == null).length;
  const expenseTotal = sum(expenses, (e) => e.amount);
  const grossProfit = productSales - cogs;
  const netProfit = grossSales - cogs - expenseTotal;

  // Time series: by day up to ~2 months, else by month.
  const days = Math.round((range.to.getTime() - range.from.getTime()) / DAY);
  const byMonth = days > 62;
  const bucketKey = (d: Date) => (byMonth ? lagosDay(d).slice(0, 7) : lagosDay(d));
  const buckets = new Map<string, { sales: number; orders: number }>();
  for (let t = range.from.getTime(); t < range.to.getTime(); t += DAY) {
    const k = bucketKey(new Date(t));
    if (!buckets.has(k)) buckets.set(k, { sales: 0, orders: 0 });
  }
  for (const o of kept) {
    const b = buckets.get(bucketKey(o.paidAt!));
    if (b) { b.sales += o.total; b.orders += 1; }
  }

  const group = <K extends string>(rows: typeof kept, key: (o: (typeof kept)[number]) => K) => {
    const m = new Map<K, { amount: number; orders: number }>();
    for (const o of rows) {
      const k = key(o);
      const g = m.get(k) ?? { amount: 0, orders: 0 };
      g.amount += o.total; g.orders += 1;
      m.set(k, g);
    }
    return [...m.entries()].map(([k, v]) => ({ key: k, ...v })).sort((a, b) => b.amount - a.amount);
  };

  const products = new Map<string, { name: string; units: number; revenue: number; cost: number; costKnown: boolean }>();
  for (const i of items) {
    const p = products.get(i.productId) ?? { name: i.productName, units: 0, revenue: 0, cost: 0, costKnown: true };
    p.units += i.quantity;
    p.revenue += i.unitPrice * i.quantity;
    p.cost += (i.unitCost ?? 0) * i.quantity;
    if (i.unitCost == null) p.costKnown = false;
    products.set(i.productId, p);
  }

  const expenseByCategory = new Map<string, number>();
  for (const e of expenses) expenseByCategory.set(e.category, (expenseByCategory.get(e.category) ?? 0) + e.amount);

  const stockUnits = sum(variants, (v) => v.stock);
  const stockRetail = sum(variants, (v) => (v.price ?? v.product.price) * v.stock);
  const stockCost = sum(variants, (v) => (v.product.costPrice ?? 0) * v.stock);
  const stockWithoutCost = variants.filter((v) => v.product.costPrice == null).reduce((n, v) => n + v.stock, 0);

  return {
    range,
    totals: {
      grossSales, productSales, deliveryFees, discounts, cogs, grossProfit, expenseTotal, netProfit,
      orders: kept.length, unitsSold, avgOrder: kept.length ? Math.round(grossSales / kept.length) : 0,
      resellerOrders: kept.filter((o) => o.isReseller).length,
      refundsOwed: sum(refunded, (o) => o.total), refundOrders: refunded.length,
      pendingValue: pending._sum.total ?? 0, pendingOrders: pending._count,
      linesWithoutCost,
    },
    series: [...buckets.entries()].map(([key, v]) => ({ key, ...v })),
    byMonth,
    byMethod: group(kept, (o) => o.paymentMethod),
    byState: group(kept, (o) => o.state).slice(0, 8),
    topProducts: [...products.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    expenses,
    expenseByCategory: [...expenseByCategory.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    stock: { units: stockUnits, retail: stockRetail, cost: stockCost, unitsWithoutCost: stockWithoutCost },
    ordersForExport: kept.concat(refunded),
  };
}
