import Image from "next/image";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { DeviceZone } from "./zones";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { naira, percentOff } from "@/lib/money";

/** Product photo with a branded placeholder when no photo exists yet. */
export function ProductImage({
  src,
  alt,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw",
  priority,
  className = "",
}: {
  src: string | null | undefined;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src) {
    return (
      <span className={`absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_35%,#1f1a0c,#000_70%)] ${className}`}>
        <VStack gap={3} hAlign="center">
          <Image src="/brand/logo-icon.png" alt="" width={64} height={64} className="opacity-80" />
          <span className="eyebrow text-[0.62rem]">Photo coming soon</span>
        </VStack>
      </span>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
}

export function Price({ price, compareAt, size = "base" }: { price: number; compareAt?: number | null; size?: "base" | "lg" | "2xl" }) {
  const off = percentOff(price, compareAt);
  return (
    <HStack gap={2} vAlign="center" wrap="wrap">
      <Text weight="semibold" size={size} hasTabularNumbers>{naira(price)}</Text>
      {off > 0 && compareAt ? (
        <>
          <Text size="sm" color="secondary" hasStrikethrough hasTabularNumbers>{naira(compareAt)}</Text>
          <VisuallyHidden>{off}% off</VisuallyHidden>
        </>
      ) : null}
    </HStack>
  );
}

export function SaleBadge({ price, compareAt }: { price: number; compareAt?: number | null }) {
  const off = percentOff(price, compareAt);
  if (!off) return null;
  return <Badge variant="yellow" label={`−${off}%`} />;
}

export function Stars({ value, count }: { value: number; count?: number }) {
  const full = Math.round(value);
  return (
    <HStack gap={1.5} vAlign="center">
      <span className="text-sm tracking-tight text-gold-deep" role="img" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
        {"★".repeat(full)}
        <span className="opacity-30">{"★".repeat(5 - full)}</span>
      </span>
      {count != null && <Text type="supporting" color="secondary">({count})</Text>}
    </HStack>
  );
}

/** Small gold capitals above a heading. */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text type="label" color="accent" className="eyebrow">{children}</Text>;
}

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: React.ReactNode }) {
  return (
    <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap" className="mb-8">
      <VStack gap={2}>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Heading level={2} className="font-display text-4xl md:text-5xl">{title}</Heading>
      </VStack>
      {action}
    </HStack>
  );
}

export function PageHero({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line bg-[radial-gradient(ellipse_at_top,#1d180a,#000_65%)]">
      <VStack gap={4} className="container-x py-14 md:py-20">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Heading level={1} className="max-w-3xl font-display text-5xl md:text-6xl">{title}</Heading>
        {children && <Text as="div" type="large" color="secondary" className="max-w-2xl">{children}</Text>}
      </VStack>
    </section>
  );
}

/** WhatsApp's own glyph (brand mark, not in the icon set). */
export function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.2 8.2 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.4-.5.3-.5v-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.4 13.4 0 0 0 5.2 4.6c.7.3 1.3.5 1.7.6a4.2 4.2 0 0 0 1.9.1 3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.2-.3-.2-.6-.4M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8M20.5 3.5A11.8 11.8 0 0 0 1.9 17.7L.2 24l6.4-1.7A11.8 11.8 0 0 0 24 12a11.7 11.7 0 0 0-3.5-8.5" />
    </svg>
  );
}

/** Long-form policy text on a panel that follows the phone or PC light/dark setting. */
export function ProsePanel({ children }: { children: React.ReactNode }) {
  return (
    <DeviceZone>
      <Card padding={8} maxWidth={768}>
        <Text as="div" className="prose-glam">{children}</Text>
      </Card>
    </DeviceZone>
  );
}
