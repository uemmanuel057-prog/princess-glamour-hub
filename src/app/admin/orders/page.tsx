import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { Badge } from "@astryxdesign/core/Badge";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { naira } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/orders";
import { AdminTitle, Panel, StatusBadge } from "../ui";
import { FilterSelect, SearchBox } from "../nav";

const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[];

export default async function AdminOrders({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(sp.attention ? { needsAttention: true } : {}),
    ...(q
      ? { OR: [{ reference: { contains: q.toUpperCase() } }, { email: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] }
      : {}),
  };
  const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { _count: { select: { items: true, proofs: true } } } });

  return (
    <>
      <AdminTitle title="Orders" />
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <HStack gap={2} vAlign="center" wrap="wrap">
          <FilterSelect param="status" label="Status" value={status ?? "all"} drop={["attention"]} options={[{ value: "all", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))]} />
          <FilterSelect param="attention" label="Attention" value={sp.attention ? "1" : "all"} options={[{ value: "all", label: "Any order" }, { value: "1", label: "Needs attention" }]} />
        </HStack>
        <SearchBox label="Reference, email, name, phone" defaultValue={q} />
      </HStack>
      <Panel>
        <Table density="compact" hasHover verticalAlign="top">
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell>Order</TableHeaderCell>
              <TableHeaderCell>Date</TableHeaderCell>
              <TableHeaderCell>Customer</TableHeaderCell>
              <TableHeaderCell>Items</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Payment</TableHeaderCell>
              <TableHeaderCell>Total</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>
                  <HStack gap={1.5} vAlign="center" wrap="wrap">
                    <Link href={`/admin/orders/${o.id}`}>{o.reference}</Link>
                    {o.needsAttention && <Badge variant="warning" label="Attention" />}
                    {o.isReseller && <Badge variant="yellow" label="Reseller" />}
                  </HStack>
                </TableCell>
                <TableCell><Text type="supporting" textWrap="nowrap">{o.createdAt.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</Text></TableCell>
                <TableCell>
                  <VStack gap={0}>
                    <Text>{o.customerName}</Text>
                    <Text type="supporting" color="secondary">{o.city}, {o.state}</Text>
                  </VStack>
                </TableCell>
                <TableCell>
                  <VStack gap={0}>
                    <Text hasTabularNumbers>{o._count.items}</Text>
                    {o._count.proofs > 0 && <Text type="supporting" color="secondary">Receipt uploaded</Text>}
                  </VStack>
                </TableCell>
                <TableCell><StatusBadge status={o.status} /></TableCell>
                <TableCell><Text type="supporting">{o.paymentMethod.replace("_", " ")}</Text></TableCell>
                <TableCell><Text hasTabularNumbers>{naira(o.total)}</Text></TableCell>
              </TableRow>
            ))}
            {orders.length === 0 && <TableRow><TableCell colSpan={7}><Text color="secondary">No orders found.</Text></TableCell></TableRow>}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
