import type { Metadata } from "next";
import Image from "next/image";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getViewableOrder, STATUS_FLOW, STATUS_LABEL } from "@/lib/orders";
import { availablePaymentMethods } from "@/lib/payments";
import { transferAccount } from "@/lib/payments/moniepoint";
import { naira } from "@/lib/money";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { Eyebrow, WhatsAppIcon } from "@/components/ui/primitives";
import { DeviceZone } from "@/components/ui/zones";
import { AutoRefresh, CopyButton, PayNow, ReceiptUpload, Reorder } from "./order-client";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

async function OrderView({ params, searchParams }: PageProps<"/orders/[reference]">) {
  const [{ reference }, sp] = await Promise.all([params, searchParams]);
  const token = typeof sp.t === "string" ? sp.t : undefined;
  const user = await getCurrentUser();
  const order = await getViewableOrder(reference, user, token);
  if (!order) notFound();

  const pending = order.status === "PENDING_PAYMENT";
  const stepIndex = STATUS_FLOW.indexOf(order.status);
  const bank = transferAccount();
  const gateways = availablePaymentMethods().filter((m) => m.method !== "MONIEPOINT_TRANSFER");
  const transferAvailable = availablePaymentMethods().some((m) => m.method === "MONIEPOINT_TRANSFER");
  const eventAt = (s: string) => order.events.find((e) => e.status === s)?.createdAt;

  const row = (label: string, value: string) => (
    <HStack hAlign="between">
      <Text color="secondary">{label}</Text>
      <Text hasTabularNumbers>{value}</Text>
    </HStack>
  );

  return (
    <section className="container-x py-10 md:py-14">
      {order.status !== "DELIVERED" && order.status !== "CANCELLED" && <AutoRefresh seconds={pending ? 15 : 60} />}
      <VStack gap={3}>
        <Eyebrow>Order {order.reference}</Eyebrow>
        <Heading level={1} className="font-display text-5xl">
          {pending ? "Almost there!" : order.status === "CANCELLED" ? "Order cancelled" : `Thank you, ${order.customerName.split(" ")[0]}!`}
        </Heading>
        <Text as="p" color="secondary">
          {pending
            ? order.paymentMethod === "MONIEPOINT_TRANSFER"
              ? "Complete your bank transfer below and we'll confirm your order as soon as it lands."
              : "Your order is saved and waiting for payment."
            : `Placed ${order.createdAt.toLocaleDateString("en-NG", { dateStyle: "long" })}. We'll keep this page updated.`}
        </Text>
        {sp.warn && pending && <Banner status="warning" title="We couldn't open the payment page. Try again below or pay by transfer." />}
      </VStack>

      {/* Status tracker */}
      {order.status !== "CANCELLED" && (
        <ol className="mt-10 grid grid-cols-5 gap-2" aria-label="Order progress">
          {STATUS_FLOW.map((s, i) => {
            const done = i <= stepIndex;
            const at = eventAt(s);
            return (
              <li key={s} aria-current={i === stepIndex ? "step" : undefined}>
                <VStack gap={2}>
                  <span className={`block h-1.5 rounded-full ${done ? "bg-gold" : "bg-ivory/15"}`} />
                  <Text type="supporting" color={done ? "primary" : "secondary"}>{STATUS_LABEL[s]}</Text>
                  {at && (
                    <Text type="supporting" color="secondary" className="hidden md:block">
                      {at.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                    </Text>
                  )}
                </VStack>
              </li>
            );
          })}
        </ol>
      )}
      {order.trackingInfo && (
        <span className="mt-4 block">
          <Banner status="info" title="Delivery update" description={order.trackingInfo} />
        </span>
      )}

      <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        <DeviceZone>
          <VStack gap={8}>
            {pending && order.paymentMethod === "MONIEPOINT_TRANSFER" && (
              <Card padding={6}>
                <VStack gap={5}>
                  <VStack gap={2}>
                    <Heading level={2} className="font-display text-3xl">Pay by bank transfer</Heading>
                    <Text as="p" color="secondary">
                      Transfer exactly <Text weight="semibold" color="primary">{naira(order.total)}</Text> and use your order reference as the narration.
                    </Text>
                  </VStack>
                  <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
                    {[
                      ["Amount", naira(order.total), String(order.total / 100)],
                      ["Narration / reference", order.reference, order.reference],
                      ["Bank", bank.bank, bank.bank],
                      ["Account number", bank.accountNumber, bank.accountNumber],
                      ["Account name", bank.accountName, bank.accountName],
                    ].map(([k, v, copy]) => (
                      <Card key={k} variant="muted" padding={3}>
                        <HStack hAlign="between" vAlign="center" gap={3}>
                          <VStack gap={0.5}>
                            <Text type="supporting" color="secondary">{k}</Text>
                            <Text weight="semibold">{v}</Text>
                          </VStack>
                          <CopyButton value={copy} label={k} />
                        </HStack>
                      </Card>
                    ))}
                  </Grid>
                  <Divider />
                  <VStack gap={3}>
                    <Heading level={3} className="font-display text-2xl">Sent it? Upload your receipt</Heading>
                    <Text as="p" color="secondary">Optional, but it helps us confirm faster. Or send it to us on WhatsApp.</Text>
                    {order.proofs.length > 0 && <Banner status="success" title={`Receipt received (${order.proofs.length}). We'll confirm shortly.`} />}
                    <ReceiptUpload reference={order.reference} token={token} />
                  </VStack>
                  {gateways.length > 0 && (
                    <>
                      <Divider />
                      <VStack gap={3}>
                        <Text color="secondary">Prefer to pay instantly online?</Text>
                        <PayNow reference={order.reference} token={token} methods={gateways} />
                      </VStack>
                    </>
                  )}
                </VStack>
              </Card>
            )}

            {pending && order.paymentMethod !== "MONIEPOINT_TRANSFER" && (
              <Card padding={6}>
                <VStack gap={4}>
                  <Heading level={2} className="font-display text-3xl">Complete your payment</Heading>
                  <Text as="p" color="secondary">
                    Total due: <Text weight="semibold" color="primary">{naira(order.total)}</Text>. Already paid? This page updates automatically.
                  </Text>
                  <PayNow reference={order.reference} token={token} methods={gateways} transfer={transferAvailable} />
                </VStack>
              </Card>
            )}

            <Card padding={6}>
              <VStack gap={4}>
                <Heading level={2} className="font-display text-3xl">Items</Heading>
                <List hasDividers edge="flush">
                  {order.items.map((i) => (
                    <ListItem
                      key={i.id}
                      align="start"
                      startContent={
                        <span className="relative block h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-black">
                          {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
                        </span>
                      }
                      label={i.productName}
                      description={[i.variantLabel, `Qty ${i.quantity} × ${naira(i.unitPrice)}`].filter(Boolean).join(" · ")}
                      endContent={<Text hasTabularNumbers>{naira(i.unitPrice * i.quantity)}</Text>}
                    />
                  ))}
                </List>
                <Divider />
                <VStack gap={2}>
                  {row("Subtotal", naira(order.subtotal))}
                  {order.discount > 0 && row(`Discount${order.promoCode ? ` (${order.promoCode})` : ""}`, `−${naira(order.discount)}`)}
                  {row("Delivery", naira(order.shippingFee))}
                  <HStack hAlign="between">
                    <Text type="large" weight="semibold">Total</Text>
                    <Text type="large" weight="semibold" hasTabularNumbers>{naira(order.total)}</Text>
                  </HStack>
                </VStack>
                {!pending && (
                  <HStack>
                    <Reorder variantIds={order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }))} />
                  </HStack>
                )}
              </VStack>
            </Card>
          </VStack>
        </DeviceZone>

        <VStack gap={5} className="h-fit">
          <Card variant="muted" padding={6}>
            <VStack gap={1}>
              <Heading level={2} className="mb-2 font-display text-2xl">Delivering to</Heading>
              <Text>{order.customerName}</Text>
              <Text color="secondary">{order.addressLine}</Text>
              <Text color="secondary">{order.city}, {order.state}</Text>
              <Text color="secondary">{order.phone}</Text>
              {order.notes && <Text color="secondary">Note: {order.notes}</Text>}
            </VStack>
          </Card>
          <Button
            label="Questions? Chat with us"
            size="lg"
            width="100%"
            icon={<WhatsAppIcon className="h-4 w-4" />}
            href={whatsappLink(`Hello ${site.name}! I have a question about order ${order.reference}.`)}
            target="_blank"
            rel="noopener noreferrer"
          />
          {user ? (
            <Button label="All my orders" size="lg" width="100%" href="/account" />
          ) : (
            <Text type="supporting" color="secondary" justify="center">
              Bookmark this page to track your order. You can also find it with your reference and email on the Track page.
            </Text>
          )}
        </VStack>
      </section>
    </section>
  );
}

export default function OrderPage(props: PageProps<"/orders/[reference]">) {
  return (
    <Suspense fallback={<section className="container-x py-24"><Skeleton height={384} radius={4} /></section>}>
      <OrderView {...props} />
    </Suspense>
  );
}
