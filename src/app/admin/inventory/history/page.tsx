import { Badge } from "@astryxdesign/core/Badge";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { REASON_LABEL } from "@/lib/stock";
import type { StockReason } from "@/generated/prisma/client";
import { AdminTitle, Panel, lagosTime } from "../../ui";
import { FilterSelect, SearchBox } from "../../nav";

export const metadata = { title: "Stock history" };

const REASONS = Object.keys(REASON_LABEL) as StockReason[];

export default async function StockHistory({ searchParams }: PageProps<"/admin/inventory/history">) {
  await requireAdmin();
  const sp = await searchParams;
  const reason = REASONS.includes(sp.reason as StockReason) ? (sp.reason as StockReason) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const moves = await db.stockMovement.findMany({
    where: {
      ...(reason ? { reason } : {}),
      ...(q ? { OR: [{ variant: { sku: { contains: q, mode: "insensitive" } } }, { variant: { product: { name: { contains: q, mode: "insensitive" } } } }, { orderRef: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { variant: { select: { sku: true, size: true, color: true, product: { select: { id: true, name: true } } } } },
  });

  return (
    <>
      <AdminTitle title="Stock history" back={{ href: "/admin/inventory", label: "Inventory" }} />
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <FilterSelect param="reason" label="Reason" value={reason ?? "all"} options={[{ value: "all", label: "All reasons" }, ...REASONS.map((r) => ({ value: r, label: REASON_LABEL[r] }))]} />
        <SearchBox label="Product, SKU or order ref" defaultValue={q} />
      </HStack>
      <Panel>
        <Table density="compact" verticalAlign="top">
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell>When</TableHeaderCell>
              <TableHeaderCell>Item</TableHeaderCell>
              <TableHeaderCell>Reason</TableHeaderCell>
              <TableHeaderCell>Change</TableHeaderCell>
              <TableHeaderCell>Stock after</TableHeaderCell>
              <TableHeaderCell>By / note</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {moves.map((m) => (
              <TableRow key={m.id}>
                <TableCell><Text type="supporting" color="secondary" textWrap="nowrap">{lagosTime(m.createdAt)}</Text></TableCell>
                <TableCell>
                  <VStack gap={0}>
                    <Link href={`/admin/products/${m.variant.product.id}`}>{m.variant.product.name}</Link>
                    <Text type="supporting" color="secondary">{[m.variant.color, m.variant.size].filter(Boolean).join(" / ")} · {m.variant.sku}</Text>
                  </VStack>
                </TableCell>
                <TableCell>
                  <VStack gap={0}>
                    <Text>{REASON_LABEL[m.reason]}</Text>
                    {m.orderRef && <Text type="code">{m.orderRef}</Text>}
                  </VStack>
                </TableCell>
                <TableCell><Badge variant={m.delta > 0 ? "success" : "error"} label={m.delta > 0 ? `+${m.delta}` : `−${-m.delta}`} /></TableCell>
                <TableCell><Text hasTabularNumbers>{m.stockAfter}</Text></TableCell>
                <TableCell>
                  <VStack gap={0}>
                    <Text type="supporting" color="secondary">{m.byName?.replace(/_/g, " ") ?? "—"}</Text>
                    {m.note && <Text type="supporting">{m.note}</Text>}
                  </VStack>
                </TableCell>
              </TableRow>
            ))}
            {moves.length === 0 && <TableRow><TableCell colSpan={6}><Text color="secondary">No stock changes recorded yet.</Text></TableCell></TableRow>}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
