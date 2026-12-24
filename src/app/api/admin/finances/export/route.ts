import { getAdminOrNull } from "@/lib/auth";
import { financeReport, lagosDay, resolveRange } from "@/lib/finance";

// Values starting with = + - @ are prefixed so spreadsheet apps don't run them as formulas.
const cell = (v: string | number | null | undefined) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const ngn = (kobo: number) => (kobo / 100).toFixed(2);

/** CSV of paid orders and expenses for the chosen period (for the accountant / Excel). */
export async function GET(req: Request) {
  if (!(await getAdminOrNull())) return new Response("Not found", { status: 404 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const range = resolveRange(sp);
  const r = await financeReport(range);

  const rows: (string | number | null)[][] = [
    ["Type", "Date (Lagos)", "Reference / category", "Status", "Payment method", "State", "Items", "Subtotal", "Discount", "Delivery", "Total", "Cost of goods", "Note"],
  ];
  for (const o of r.ordersForExport) {
    const cogs = o.items.reduce((n, i) => n + (i.unitCost ?? 0) * i.quantity, 0);
    rows.push([
      "Order", lagosDay(o.paidAt!), o.reference, o.status, o.paymentMethod, o.state,
      o.items.reduce((n, i) => n + i.quantity, 0), ngn(o.subtotal), ngn(o.discount), ngn(o.shippingFee), ngn(o.total), ngn(cogs),
      o.status === "CANCELLED" ? "Cancelled after payment: refund owed" : "",
    ]);
  }
  for (const e of r.expenses) {
    rows.push(["Expense", lagosDay(e.date), e.category, "", "", "", "", "", "", "", ngn(-e.amount), "", e.note ?? ""]);
  }
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const name = `princess-glamour-finances-${lagosDay(range.from)}-to-${lagosDay(new Date(range.to.getTime() - 1))}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
