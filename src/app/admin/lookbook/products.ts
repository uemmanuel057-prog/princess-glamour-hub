import "server-only";
import { db } from "@/lib/db";

/** Products a pin can point at (archived ones are left out). */
export async function productOptions() {
  const products = await db.product.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  return products.map((p) => ({ value: p.id, label: p.name }));
}
