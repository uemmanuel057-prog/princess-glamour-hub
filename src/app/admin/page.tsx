import { connection } from "next/server";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Heading } from "@astryxdesign/core/Heading";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { naira } from "@/lib/money";
import { financeReport, lagosDay, resolveRange } from "@/lib/finance";
import { REASON_LABEL } from "@/lib/stock";
import type { OrderStatus } from "@/generated/prisma/client";
import { AdminTitle, Panel, StatTile, StatusBadge, lagosTime } from "./ui";
import { SalesChart } from "./sales-chart";

const PIPELINE: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PROCESSING", "DISPATCHED", "DELIVERED", "CANCELLED"];

export default async function AdminDashboard() {
  await connection();
  const admin = await requireAdmin(); // checked per page: layouts are skipped on client navigation
  const report = await financeReport(resolveRange({ period: "30d" }));
  const [byStatus, attention, lowStock, outOfStock, recent, inquiries, lowList, moves, proofs] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.count({ where: { needsAttention: true, status: { not: "CANCELLED" } } }),
    db.variant.count({ where: { isActive: true, stock: { gt: 0, lte: 3 }, product: { status: "ACTIVE" } } }),
    db.variant.count({ where: { isActive: true, stock: 0, product: { status: "ACTIVE" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.wholesaleInquiry.count({ where: { handled: false } }),
    db.variant.findMany({
      where: { isActive: true, stock: { lte: 3 }, product: { status: "ACTIVE" } },
      orderBy: [{ stock: "asc" }, { sku: "asc" }],
      take: 6,
      include: { product: { select: { name: true } } },
    }),
    db.stockMovement.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { variant: { select: { sku: true, product: { select: { name: true } } } } } }),
    db.order.count({ where: { status: "PENDING_PAYMENT", proofs: { some: {} } } }),
  ]);

  const count = (s: OrderStatus) => byStatus.find((b) => b.status === s)?._count ?? 0;
  const today = lagosDay(new Date());
  const todaySales = report.series.find((s) => s.key === today) ?? { sales: 0, orders: 0 };
  const week = report.series.slice(-7).reduce((a, s) => ({ sales: a.sales + s.sales, orders: a.orders + s.orders }), { sales: 0, orders: 0 });
  const t = report.totals;
  const toDispatch = count("PAID") + count("PROCESSING");

  return (
    <>
      <AdminTitle
        title={`Good day, ${admin.name.split(" ")[0]}`}
        action={
          <HStack gap={2} wrap="wrap">
            <Button href="/admin/products/new" label="New product" variant="primary" />
            <Button href="/admin/inventory" label="Update stock" />
            <Button href="/admin/finances" label="Finances" />
          </HStack>
        }
      />

      <Grid columns={{ minWidth: 200, max: 4 }} gap={3}>
        <StatTile label="Today" value={naira(todaySales.sales)} sub={`${todaySales.orders} paid orders`} href="/admin/finances?period=today" />
        <StatTile label="Last 7 days" value={naira(week.sales)} sub={`${week.orders} paid orders`} href="/admin/finances?period=7d" />
        <StatTile label="Last 30 days" value={naira(t.grossSales)} sub={`Avg order ${naira(t.avgOrder)}`} href="/admin/finances" />
        <StatTile
          label="Net profit, 30 days"
          value={naira(t.netProfit)}
          sub="After cost of goods & expenses"
          href="/admin/finances"
          tone={t.netProfit < 0 ? { variant: "error", label: "Loss" } : undefined}
        />
      </Grid>

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <Panel title="Sales, last 30 days" link={{ href: "/admin/finances", label: "Full report" }}>
          <SalesChart series={report.series} byMonth={false} height="h-40" />
        </Panel>
        <Panel title="Order pipeline" link={{ href: "/admin/orders", label: "All orders" }}>
          <List hasDividers density="compact">
            {PIPELINE.map((s) => (
              <ListItem key={s} href={`/admin/orders?status=${s}`} label={<StatusBadge status={s} />} endContent={<Text weight="semibold" hasTabularNumbers>{count(s)}</Text>} />
            ))}
          </List>
        </Panel>
      </Grid>

      <Heading level={2}>Needs you</Heading>
      <Grid columns={{ minWidth: 180, max: 6 }} gap={3}>
        <StatTile label="Transfers to check" value={count("PENDING_PAYMENT")} sub={proofs ? `${proofs} with a receipt` : "Awaiting payment"} href="/admin/orders?status=PENDING_PAYMENT" tone={proofs > 0 ? { variant: "warning", label: "Check" } : undefined} />
        <StatTile label="To pack & dispatch" value={toDispatch} sub="Paid or processing" href="/admin/orders?status=PAID" tone={count("PAID") > 0 ? { variant: "warning", label: "Ship" } : undefined} />
        <StatTile label="Needs attention" value={attention} sub="Payment or stock issues" href="/admin/orders?attention=1" tone={attention > 0 ? { variant: "error", label: "Fix" } : undefined} />
        <StatTile label="Low / out of stock" value={`${lowStock} / ${outOfStock}`} sub="Variants at 1–3 / 0" href="/admin/inventory?filter=low" tone={outOfStock > 0 ? { variant: "error", label: "Restock" } : undefined} />
        <StatTile label="Reseller enquiries" value={inquiries} sub="Not yet handled" href="/admin/wholesale" tone={inquiries > 0 ? { variant: "warning", label: "Reply" } : undefined} />
        <StatTile label="Awaiting payment" value={naira(t.pendingValue)} sub="Placed in last 30 days" href="/admin/orders?status=PENDING_PAYMENT" />
      </Grid>

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <Panel title="Recent orders" link={{ href: "/admin/orders", label: "All orders" }}>
          <Table density="compact" hasHover emptyState={<Text color="secondary">No orders yet.</Text>}>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Order</TableHeaderCell>
                <TableHeaderCell>Customer</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Total</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <HStack gap={2} vAlign="center"><Link href={`/admin/orders/${o.id}`}>{o.reference}</Link>{o.needsAttention && <Badge variant="warning" label="Attention" />}</HStack>
                  </TableCell>
                  <TableCell><Text>{o.customerName}</Text> <Text type="supporting" color="secondary">{o.state}</Text></TableCell>
                  <TableCell><StatusBadge status={o.status} /></TableCell>
                  <TableCell><Text hasTabularNumbers>{naira(o.total)}</Text></TableCell>
                </TableRow>
              ))}
              {recent.length === 0 && <TableRow><TableCell colSpan={4}><Text color="secondary">No orders yet.</Text></TableCell></TableRow>}
            </TableBody>
          </Table>
        </Panel>

        <Panel title="Running low" link={{ href: "/admin/inventory?filter=low", label: "Restock" }}>
          {lowList.length === 0 ? (
            <Text color="secondary">Everything is well stocked.</Text>
          ) : (
            <List hasDividers density="compact">
              {lowList.map((v) => (
                <ListItem
                  key={v.id}
                  label={v.product.name}
                  description={[v.color, v.size].filter(Boolean).join(" / ") || v.sku}
                  endContent={<Badge variant={v.stock === 0 ? "error" : "warning"} label={v.stock === 0 ? "Out" : `${v.stock} left`} />}
                />
              ))}
            </List>
          )}
        </Panel>

        <Panel title="Best sellers, 30 days">
          {report.topProducts.length === 0 ? (
            <Text color="secondary">No sales yet.</Text>
          ) : (
            <List hasDividers density="compact" listStyle="decimal">
              {report.topProducts.slice(0, 5).map((p) => (
                <ListItem key={p.name} label={p.name} description={`${p.units} sold`} endContent={<Text weight="semibold" hasTabularNumbers>{naira(p.revenue)}</Text>} />
              ))}
            </List>
          )}
        </Panel>

        <Panel title="Latest stock changes" link={{ href: "/admin/inventory/history", label: "History" }}>
          {moves.length === 0 ? (
            <Text color="secondary">No stock changes logged yet.</Text>
          ) : (
            <List hasDividers density="compact">
              {moves.map((m) => (
                <ListItem
                  key={m.id}
                  label={m.variant.product.name}
                  description={`${REASON_LABEL[m.reason]} · ${lagosTime(m.createdAt)}`}
                  endContent={<Badge variant={m.delta > 0 ? "success" : "error"} label={m.delta > 0 ? `+${m.delta}` : `−${-m.delta}`} />}
                />
              ))}
            </List>
          )}
        </Panel>
      </Grid>
    </>
  );
}
