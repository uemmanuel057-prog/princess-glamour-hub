import "server-only";
import type { Prisma, StockReason } from "@/generated/prisma/client";

export const REASON_LABEL: Record<StockReason, string> = {
  RESTOCK: "Restock",
  SALE: "Sale",
  RETURN: "Customer return",
  DAMAGED: "Damaged / lost",
  CANCELLED: "Order cancelled",
  STOCKTAKE: "Stock-take",
  ADJUSTMENT: "Adjustment",
};

type Move = { variantId: string; delta: number; reason: StockReason; note?: string | null; orderRef?: string | null; byName?: string | null };

/**
 * Change a variant's stock and log the change, inside the caller's transaction.
 * Removals use UPDATE … WHERE stock >= n, so stock never goes negative and two staff
 * removing the last unit at once can't both succeed. Returns false if there wasn't enough.
 */
export async function moveStock(tx: Prisma.TransactionClient, m: Move): Promise<boolean> {
  if (!Number.isInteger(m.delta) || m.delta === 0) return true;
  const res =
    m.delta > 0
      ? await tx.variant.updateMany({ where: { id: m.variantId }, data: { stock: { increment: m.delta } } })
      : await tx.variant.updateMany({ where: { id: m.variantId, stock: { gte: -m.delta } }, data: { stock: { decrement: -m.delta } } });
  if (res.count === 0) return false;
  const v = await tx.variant.findUniqueOrThrow({ where: { id: m.variantId }, select: { stock: true } });
  await tx.stockMovement.create({
    data: { variantId: m.variantId, delta: m.delta, stockAfter: v.stock, reason: m.reason, note: m.note ?? null, orderRef: m.orderRef ?? null, byName: m.byName ?? null },
  });
  return true;
}

/** Set stock to an exact count (stock-take) and log the difference. */
export async function setStockTo(tx: Prisma.TransactionClient, variantId: string, count: number, byName: string, reason: StockReason = "STOCKTAKE", note?: string) {
  const v = await tx.variant.findUnique({ where: { id: variantId }, select: { stock: true } });
  if (!v || v.stock === count) return;
  await tx.variant.update({ where: { id: variantId }, data: { stock: count } });
  await tx.stockMovement.create({ data: { variantId, delta: count - v.stock, stockAfter: count, reason, note: note ?? null, byName } });
}
