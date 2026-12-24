import type { OrderStatus } from "@/generated/prisma/client";
import { STATUS_LABEL } from "@/lib/orders";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

type BadgeVariant = "neutral" | "info" | "success" | "warning" | "error" | "purple" | "blue";

export const STATUS_VARIANT: Record<OrderStatus, BadgeVariant> = {
  PENDING_PAYMENT: "warning",
  PAID: "info",
  PROCESSING: "purple",
  DISPATCHED: "blue",
  DELIVERED: "success",
  CANCELLED: "neutral",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={STATUS_VARIANT[status]} label={STATUS_LABEL[status]} />;
}

/** Page heading with optional back link and actions. */
export function AdminTitle({ title, action, back }: { title: string; action?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <VStack gap={2}>
      {back && <Link href={back.href} type="supporting">← {back.label}</Link>}
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Heading level={1}>{title}</Heading>
        {action}
      </HStack>
    </VStack>
  );
}

/** A titled group of content on the page. */
export function Panel({ title, link, description, children }: { title?: string; link?: { href: string; label: string }; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Section padding={5}>
      <VStack gap={4}>
        {(title || link) && (
          <VStack gap={1}>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              {title && <Heading level={2}>{title}</Heading>}
              {link && <Link href={link.href}>{link.label}</Link>}
            </HStack>
            {description && <Text type="supporting" color="secondary">{description}</Text>}
          </VStack>
        )}
        {children}
      </VStack>
    </Section>
  );
}

/** One headline number. `tone` adds a status badge when something needs action. */
export function StatTile({ label, value, sub, href, tone }: { label: string; value: React.ReactNode; sub?: string; href?: string; tone?: { variant: "warning" | "error" | "success"; label: string } }) {
  return (
    <Card>
      <VStack gap={1}>
        <HStack gap={2} hAlign="between" vAlign="center">
          {href ? <Link href={href} type="supporting">{label}</Link> : <Text type="supporting" color="secondary">{label}</Text>}
          {tone && <Badge variant={tone.variant} label={tone.label} />}
        </HStack>
        <Text size="2xl" weight="semibold" hasTabularNumbers>{value}</Text>
        {sub && <Text type="supporting" color="secondary">{sub}</Text>}
      </VStack>
    </Card>
  );
}

/** Label / value row for small definition lists. */
export function Row({ label, value, isStrong }: { label: React.ReactNode; value: React.ReactNode; isStrong?: boolean }) {
  return (
    <HStack gap={4} hAlign="between">
      <Text weight={isStrong ? "semibold" : undefined}>{label}</Text>
      <Text weight={isStrong ? "semibold" : undefined} hasTabularNumbers>{value}</Text>
    </HStack>
  );
}

export const lagosTime = (d: Date) =>
  d.toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
