import Image from "next/image";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { formatPhone, site, telHref } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { Eyebrow, WhatsAppIcon } from "@/components/ui/primitives";
import { CurrentYear } from "./current-year";

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <VStack gap={4}>
      <Eyebrow>{title}</Eyebrow>
      <VStack as="ul" gap={2}>
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} color="secondary">{l.label}</Link>
          </li>
        ))}
      </VStack>
    </VStack>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-ink-2">
      <Grid columns={{ minWidth: 200 }} gap={10} className="container-x py-16">
        <VStack gap={3}>
          <Image src="/brand/logo-vertical.png" alt={site.name} width={140} height={140} className="h-auto w-32" />
          <Text as="p" color="accent" className="font-display text-2xl">{site.tagline}</Text>
          <Text as="p" type="supporting" color="secondary" className="max-w-xs">
            Accessible luxury for students, shoppers and young fashion entrepreneurs, delivered across Nigeria.
          </Text>
        </VStack>
        <Column
          title="Shop"
          links={[
            { href: "/shop?sort=new&new=1", label: "New arrivals" },
            { href: "/shop?sort=best", label: "Best sellers" },
            { href: "/sale", label: "Sales & promotions" },
            { href: "/shop?category=handbags", label: "Handbags" },
            { href: "/shop?category=footwear", label: "Footwear" },
            { href: "/wholesale", label: "Resellers & wholesale" },
          ]}
        />
        <Column
          title="Help"
          links={[
            { href: "/track", label: "Track your order" },
            { href: "/delivery", label: "Delivery" },
            { href: "/returns", label: "Returns & exchanges" },
            { href: "/policies", label: "Privacy & terms" },
            { href: "/locations", label: "Our locations" },
            { href: "/about", label: "Our story" },
          ]}
        />
        <VStack gap={4}>
          <Eyebrow>Talk to us</Eyebrow>
          <VStack as="ul" gap={2}>
            {site.phones.map((p) => (
              <li key={p}><Link href={telHref(p)} color="secondary">{formatPhone(p)}</Link></li>
            ))}
            {site.locations.map((l) => (
              <li key={l.name}><Text color="secondary">{l.area}</Text></li>
            ))}
          </VStack>
          <HStack>
            <Button
              label="Chat on WhatsApp"
              size="sm"
              icon={<WhatsAppIcon className="h-4 w-4" />}
              href={whatsappLink(`Hello ${site.name}! I have a question.`)}
              target="_blank"
              rel="noopener noreferrer"
            />
          </HStack>
        </VStack>
      </Grid>
      <Divider />
      <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap" className="container-x py-6">
        <Text type="supporting" color="secondary">© <CurrentYear /> {site.name}. All rights reserved.</Text>
        <Text type="supporting" color="secondary">Secure payments by Paystack & Moniepoint</Text>
      </HStack>
    </footer>
  );
}

export function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink(`Hello ${site.name}! I'd like to make an enquiry.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="wa-float fixed bottom-[calc(var(--tabbar-h)+1rem)] right-4 z-30 grid h-14 w-14 lg:bottom-5 lg:right-5 place-items-center rounded-full bg-[#1fa855] text-white shadow-[0_8px_30px_rgb(0_0_0/0.45)] transition hover:scale-105"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
