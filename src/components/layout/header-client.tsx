"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart, House, LayoutGrid, Menu, Search, ShoppingBag, Tag, User, type LucideIcon } from "lucide-react";
import { useStore } from "@/components/store/store-provider";
import { NAV } from "./nav";

/** Gold count bubble on a header icon. */
function Count({ n }: { n: number }) {
  return (
    <span aria-hidden className="pointer-events-none absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[0.65rem] font-bold text-black">
      {n}
    </span>
  );
}

export function HeaderActions() {
  const { cartCount, wishlist, openDrawer, ready } = useStore();
  return (
    <>
      <span className="relative hidden lg:inline-flex">
        <IconButton variant="ghost" label={`Wishlist, ${wishlist.length} items`} icon={<Icon icon={Heart} />} onClick={() => openDrawer("wishlist")} />
        {ready && wishlist.length > 0 && <Count n={wishlist.length} />}
      </span>
      <span className="relative inline-flex">
        <IconButton variant="ghost" label={`Bag, ${cartCount} items`} icon={<Icon icon={ShoppingBag} />} onClick={() => openDrawer("cart")} />
        {ready && cartCount > 0 && <Count n={cartCount} />}
      </span>
    </>
  );
}

export function AccountButton({ href, label }: { href: string; label: string }) {
  return (
    <span className="hidden sm:inline-flex">
      <IconButton variant="ghost" label={label} tooltip={label} icon={<Icon icon={User} />} href={href} />
    </span>
  );
}

export function SearchButton() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const go = () => {
    setOpen(false);
    router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <>
      <IconButton variant="ghost" label="Search products" icon={<Icon icon={Search} />} onClick={() => setOpen(true)} />
      <Dialog isOpen={open} onOpenChange={setOpen} width={560} purpose="form">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
        >
          <VStack gap={4}>
            <Text type="large" weight="semibold">Search the collection</Text>
            <HStack gap={2} vAlign="end">
              <TextInput
                label="Search products"
                isLabelHidden
                type="search"
                startIcon="search"
                value={q}
                onChange={setQ}
                hasAutoFocus
                enterKeyHint="search"
                placeholder="Hoodies, gowns, sneakers, watches…"
                width="100%"
              />
              <Button type="submit" variant="primary" label="Search" />
            </HStack>
          </VStack>
        </form>
      </Dialog>
    </>
  );
}

export function MobileMenu({ accountHref, accountLabel }: { accountHref: string; accountLabel: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const links = [...NAV, { href: "/locations", label: "Locations & delivery" }, { href: "/track", label: "Track an order" }];
  return (
    <span className="lg:hidden">
      <IconButton variant="ghost" label="Open menu" icon={<Icon icon={Menu} />} onClick={() => setOpen(true)} />
      <Drawer isOpen={open} onOpenChange={setOpen} label="Menu" width={380} experimental={{ isFullWidthOnMobile: true }}>
        <Layout
          header={<DrawerHeader title="Menu" onOpenChange={setOpen} />}
          content={
            <LayoutContent>
              <List hasDividers edge="flush" density="spacious">
                {links.map((n) => (
                  <ListItem key={n.href} href={n.href} label={<Text type="large">{n.label}</Text>} />
                ))}
              </List>
            </LayoutContent>
          }
          footer={
            <LayoutFooter hasDivider>
              <Button label={accountLabel} variant="primary" size="lg" width="100%" href={accountHref} onClick={close} />
            </LayoutFooter>
          }
        />
      </Drawer>
    </span>
  );
}

function Tab({ href, icon, label, isActive }: { href: string; icon: LucideIcon; label: string; isActive: boolean }) {
  return (
    <NextLink
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`relative flex flex-1 flex-col items-center justify-center gap-1 pt-1 text-[0.65rem] font-medium tracking-wide transition ${isActive ? "text-gold" : "text-ivory/60 hover:text-ivory"}`}
    >
      <Icon icon={icon} />
      {label}
    </NextLink>
  );
}

function TabButton({ icon, label, count, onClick, ariaLabel }: { icon: LucideIcon; label: string; count: number; onClick: () => void; ariaLabel: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="relative flex flex-1 flex-col items-center justify-center gap-1 pt-1 text-[0.65rem] font-medium tracking-wide text-ivory/60 transition hover:text-ivory"
    >
      <span className="relative inline-flex">
        <Icon icon={icon} />
        {count > 0 && (
          <span className="absolute -right-2.5 -top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-gold px-1 text-[0.6rem] font-bold text-black">{count}</span>
        )}
      </span>
      {label}
    </button>
  );
}

/** App-style bottom navigation on phones. Hidden from lg up, where the header has room for everything. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { cartCount, wishlist, openDrawer, ready } = useStore();
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[var(--tabbar-h)] border-t border-line bg-black/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
    >
      <Tab href="/" icon={House} label="Home" isActive={pathname === "/"} />
      <Tab href="/shop" icon={LayoutGrid} label="Shop" isActive={pathname.startsWith("/shop") || pathname.startsWith("/product")} />
      <Tab href="/sale" icon={Tag} label="Sale" isActive={pathname === "/sale"} />
      <TabButton icon={Heart} label="Saved" count={ready ? wishlist.length : 0} onClick={() => openDrawer("wishlist")} ariaLabel={`Wishlist, ${wishlist.length} items`} />
      <TabButton icon={ShoppingBag} label="Bag" count={ready ? cartCount : 0} onClick={() => openDrawer("cart")} ariaLabel={`Bag, ${cartCount} items`} />
    </nav>
  );
}
