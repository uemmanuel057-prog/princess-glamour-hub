import type { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Eyebrow } from "@/components/ui/primitives";
import { DeviceZone } from "@/components/ui/zones";
import { AddressForm, ProfileForm } from "./forms";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { naira } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/orders";
import { logout } from "../(auth)/actions";
import { deleteAddress, makeDefault } from "./actions";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

type BadgeVariant = "warning" | "info" | "purple" | "teal" | "success" | "neutral";
const badge: Record<string, BadgeVariant> = {
  PENDING_PAYMENT: "warning",
  PAID: "info",
  PROCESSING: "purple",
  DISPATCHED: "teal",
  DELIVERED: "success",
  CANCELLED: "neutral",
};

async function Account() {
  const user = await requireUser("/account");
  const [orders, addresses] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50, include: { _count: { select: { items: true } } } }),
    db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
  ]);

  return (
    <section className="container-x py-10 md:py-14">
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap" className="mb-10">
        <VStack gap={2}>
          <Eyebrow>My account</Eyebrow>
          <Heading level={1} className="font-display text-5xl">Hello, {user.name.split(" ")[0]}</Heading>
        </VStack>
        <form action={logout}>
          <Button type="submit" size="sm" label="Sign out" />
        </form>
      </HStack>

      <DeviceZone>
        <section className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <Card padding={6}>
            <VStack gap={4}>
              <Heading level={2} className="font-display text-3xl">Order history</Heading>
              {orders.length === 0 ? (
                <EmptyState title="No orders yet" actions={<Button label="Start shopping" variant="primary" href="/shop" />} />
              ) : (
                <List hasDividers edge="flush">
                  {orders.map((o) => (
                    <ListItem
                      key={o.id}
                      href={`/orders/${o.reference}`}
                      label={o.reference}
                      description={`${o.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium" })} · ${o._count.items} item${o._count.items > 1 ? "s" : ""}`}
                      endContent={
                        <HStack gap={3} vAlign="center">
                          <Badge variant={badge[o.status] ?? "neutral"} label={STATUS_LABEL[o.status]} />
                          <Text weight="semibold" hasTabularNumbers>{naira(o.total)}</Text>
                        </HStack>
                      }
                    />
                  ))}
                </List>
              )}
            </VStack>
          </Card>

          <VStack gap={8}>
            <Card padding={6}>
              <VStack gap={4}>
                <Heading level={2} className="font-display text-2xl">Profile</Heading>
                <ProfileForm name={user.name} phone={user.phone ?? ""} email={user.email} />
              </VStack>
            </Card>

            <Card padding={6}>
              <VStack gap={4}>
                <Heading level={2} className="font-display text-2xl">Saved addresses</Heading>
                {addresses.length > 0 && (
                  <List hasDividers edge="flush">
                    {addresses.map((a) => (
                      <ListItem
                        key={a.id}
                        align="start"
                        label={
                          <HStack gap={2} vAlign="center">
                            <Text weight="semibold">{a.fullName}</Text>
                            {a.isDefault && <Badge variant="yellow" label="Default" />}
                          </HStack>
                        }
                        description={
                          <VStack gap={2}>
                            <Text type="supporting" color="secondary">{a.line1}, {a.city}, {a.state} · {a.phone}</Text>
                            <HStack gap={2}>
                              {!a.isDefault && (
                                <form action={makeDefault.bind(null, a.id)}>
                                  <Button type="submit" size="sm" variant="ghost" label={`Make ${a.line1} the default address`}>Make default</Button>
                                </form>
                              )}
                              <form action={deleteAddress.bind(null, a.id)}>
                                <Button type="submit" size="sm" variant="ghost" label={`Delete address ${a.line1}`}>Delete</Button>
                              </form>
                            </HStack>
                          </VStack>
                        }
                      />
                    ))}
                  </List>
                )}
                <AddressForm name={user.name} phone={user.phone ?? ""} />
              </VStack>
            </Card>
          </VStack>
        </section>
      </DeviceZone>
    </section>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<section className="container-x py-24"><Skeleton height={384} radius={4} /></section>}>
      <Account />
    </Suspense>
  );
}
