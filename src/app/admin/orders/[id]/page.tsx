import { notFound } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { naira } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/orders";
import { whatsappLink } from "@/lib/whatsapp";
import type { OrderStatus } from "@/generated/prisma/client";
import { confirmTransfer, setOrderStatus, updateOrderMeta } from "../../actions";
import { AdminTitle, Panel, Row, StatusBadge } from "../../ui";
import { AreaField, CheckField, Field, Submit } from "../../fields";

const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING_PAYMENT: ["CANCELLED"],
  PAID: ["PROCESSING", "DISPATCHED", "CANCELLED"],
  PROCESSING: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["DELIVERED"],
};

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      proofs: { select: { id: true, fileName: true, senderName: true, createdAt: true } },
      user: { select: { email: true } },
    },
  });
  if (!order) notFound();
  const phoneIntl = order.phone.replace(/\D/g, "").replace(/^0/, "234");
  const next = NEXT[order.status] ?? [];
  // Only a paid order that can still be cancelled puts stock back and may need a refund.
  const paidCancellable = next.includes("CANCELLED") && order.status !== "PENDING_PAYMENT";

  return (
    <>
      <AdminTitle title={order.reference} back={{ href: "/admin/orders", label: "All orders" }} action={<StatusBadge status={order.status} />} />
      {order.needsAttention && <Banner status="warning" title="Needs attention" description={order.adminNote ?? undefined} />}

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <VStack gap={6}>
          {order.status === "PENDING_PAYMENT" && order.paymentMethod === "MONIEPOINT_TRANSFER" && (
            <Panel
              title="Confirm bank transfer"
              description={`Check the Moniepoint business account for ${naira(order.total)} with narration ${order.reference}. Confirming marks the order Paid and deducts stock.`}
            >
              {order.proofs.length > 0 && (
                <List hasDividers density="compact">
                  {order.proofs.map((p) => (
                    <ListItem
                      key={p.id}
                      label={<Link href={`/api/admin/proofs/${p.id}`} target="_blank">{p.fileName}</Link>}
                      description={[p.senderName && `Sender: ${p.senderName}`, p.createdAt.toLocaleString("en-NG")].filter(Boolean).join(" · ")}
                    />
                  ))}
                </List>
              )}
              <form action={confirmTransfer.bind(null, order.id)}>
                <HStack gap={3} vAlign="end" wrap="wrap">
                  <Field name="amount" label="Amount received (₦)" inputMode="decimal" defaultValue={order.total / 100} width={180} />
                  <Field name="txRef" label="Bank transaction ref" width={220} />
                  <Submit label="Confirm payment received" />
                </HStack>
              </form>
            </Panel>
          )}

          <Panel title="Items">
            <Table density="compact">
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Product</TableHeaderCell>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell>Qty</TableHeaderCell>
                  <TableHeaderCell>Price</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <VStack gap={0}>
                        <Text>{i.productName}</Text>
                        {i.variantLabel && <Text type="supporting" color="secondary">{i.variantLabel}</Text>}
                      </VStack>
                    </TableCell>
                    <TableCell><Text type="code">{i.sku}</Text></TableCell>
                    <TableCell><Text hasTabularNumbers>{i.quantity}</Text></TableCell>
                    <TableCell><Text hasTabularNumbers>{naira(i.unitPrice * i.quantity)}</Text></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <VStack gap={1.5}>
              <Row label="Subtotal" value={naira(order.subtotal)} />
              {order.discount > 0 && <Row label={`Discount (${order.promoCode})`} value={`−${naira(order.discount)}`} />}
              <Row label="Delivery" value={naira(order.shippingFee)} />
              <Divider />
              <Row label="Total" value={naira(order.total)} isStrong />
            </VStack>
          </Panel>

          <Panel title="Update status">
            {next.length === 0 ? (
              <Text color="secondary">No further status changes.</Text>
            ) : (
              <VStack gap={3}>
                {next.map((s) => (
                  <form key={s} action={setOrderStatus.bind(null, order.id, s)}>
                    <HStack gap={2} vAlign="end" wrap="wrap">
                      <Field name="note" label={`Note for “${STATUS_LABEL[s]}”`} placeholder={s === "DISPATCHED" ? "Courier / rider note" : "Optional"} width={260} />
                      <Submit label={`Mark ${STATUS_LABEL[s].toLowerCase()}`} variant={s === "CANCELLED" ? "destructive" : "primary"} />
                    </HStack>
                  </form>
                ))}
              </VStack>
            )}
            {paidCancellable && <Text type="supporting" color="secondary">Cancelling a paid order returns its items to stock. Refund the customer through the payment provider.</Text>}
            <Text weight="semibold">Timeline</Text>
            <List density="compact" hasDividers>
              {order.events.map((e) => (
                <ListItem key={e.id} label={STATUS_LABEL[e.status]} description={[e.createdAt.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }), e.note].filter(Boolean).join(" · ")} />
              ))}
            </List>
          </Panel>
        </VStack>

        <VStack gap={6}>
          <Panel title="Customer">
            <VStack gap={1}>
              <Text weight="semibold">{order.customerName}</Text>
              <Text>{order.email} <Text color="secondary">{order.user ? "(account)" : "(guest)"}</Text></Text>
              <Text>{order.phone}</Text>
              <Text color="secondary">{order.addressLine}, {order.city}, {order.state}</Text>
            </VStack>
            {order.notes && <Banner status="info" title="Customer note" description={order.notes} />}
            {order.isReseller && <Text weight="medium">Reseller: follow up on tier pricing</Text>}
            <HStack gap={2}>
              <Button
                href={whatsappLink(`Hello ${order.customerName.split(" ")[0]}, this is Princess Glamour Hub about your order ${order.reference}.`, phoneIntl)}
                target="_blank"
                rel="noopener noreferrer"
                label="WhatsApp customer"
              />
            </HStack>
          </Panel>
          <Panel title="Payment">
            <VStack gap={1.5}>
              <Row label="Method" value={order.paymentMethod.replace("_", " ")} />
              <Row label="Gateway ref" value={order.paymentRef ?? "—"} />
              <Row label="Provider ref" value={order.providerRef ?? "—"} />
              <Row label="Paid at" value={order.paidAt?.toLocaleString("en-NG") ?? "—"} />
            </VStack>
          </Panel>
          <Panel title="Delivery & notes">
            <form action={updateOrderMeta.bind(null, order.id)}>
              <VStack gap={3}>
                <Field name="trackingInfo" label="Tracking info" description="Shown to the customer" defaultValue={order.trackingInfo} placeholder="GIG Logistics #123, rider 0803…" />
                <AreaField name="adminNote" label="Internal note" defaultValue={order.adminNote} />
                <CheckField name="needsAttention" label="Needs attention" defaultChecked={order.needsAttention} />
                <HStack gap={2}><Submit label="Save" /></HStack>
              </VStack>
            </form>
          </Panel>
        </VStack>
      </Grid>
    </>
  );
}
