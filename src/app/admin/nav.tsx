"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { TextInput } from "@astryxdesign/core/TextInput";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import {
  BadgePercent,
  ChartColumn,
  Boxes,
  ExternalLink,
  Images,
  LayoutDashboard,
  LogOut,
  Package,
  Shirt,
  ShoppingBag,
  Tags,
  Users,
} from "lucide-react";
import { logout } from "../(store)/(auth)/actions";

const NAV = [
  { section: "Sell", items: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/admin/finances", label: "Finances", icon: ChartColumn },
  ] },
  { section: "Catalogue", items: [
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/inventory", label: "Inventory", icon: Boxes },
    { href: "/admin/categories", label: "Categories", icon: Tags },
  ] },
  { section: "Marketing", items: [
    { href: "/admin/banners", label: "Banners", icon: Images },
    { href: "/admin/lookbook", label: "Lookbook", icon: Shirt },
    { href: "/admin/promos", label: "Promo codes", icon: BadgePercent },
    { href: "/admin/wholesale", label: "Reseller enquiries", icon: Users },
  ] },
];

export function AdminNav() {
  const path = usePathname();
  const isOn = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <SideNav
      header={<SideNavHeading heading="Princess Glamour" subheading="Store admin" headingHref="/admin" />}
      footer={
        <form action={logout}>
          <HStack gap={1} wrap="wrap">
            <Button href="/" label="View store" variant="ghost" size="sm" icon={<Icon icon={ExternalLink} />} />
            <Button type="submit" label="Sign out" variant="ghost" size="sm" icon={<Icon icon={LogOut} />} />
          </HStack>
        </form>
      }
    >
      {NAV.map((g) => (
        <SideNavSection key={g.section} title={g.section}>
          {g.items.map((n) => (
            <SideNavItem key={n.href} label={n.label} href={n.href} icon={n.icon} isSelected={isOn(n.href)} />
          ))}
        </SideNavSection>
      ))}
    </SideNav>
  );
}

/** Rewrites one search param and navigates; other params stay. */
function useParam(param: string) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (value: string | null, drop: string[] = []) => {
    const next = new URLSearchParams(sp.toString());
    for (const d of drop) next.delete(d);
    if (value) next.set(param, value);
    else next.delete(param);
    const qs = next.toString();
    router.push(qs ? `${path}?${qs}` : path);
  };
}

/** A few mutually exclusive views (≤ 4) as a segmented control bound to a URL param. */
export function FilterTabs({ param, label, value, options, drop }: { param: string; label: string; value: string; options: { value: string; label: string }[]; drop?: string[] }) {
  const go = useParam(param);
  return (
    <SegmentedControl label={label} value={value} onChange={(v) => go(v && v !== "all" ? v : null, drop)}>
      {options.map((o) => <SegmentedControlItem key={o.value || "all"} value={o.value} label={o.label} />)}
    </SegmentedControl>
  );
}

/** Many views as a dropdown bound to a URL param. */
export function FilterSelect({ param, label, value, options, drop }: { param: string; label: string; value: string; options: { value: string; label: string }[]; drop?: string[] }) {
  const go = useParam(param);
  return <Selector label={label} isLabelHidden variant="secondary" options={options} value={value} onChange={(v) => go(v && v !== "all" ? v : null, drop)} />;
}

/** Search box that sets ?q= on Enter. */
export function SearchBox({ label, defaultValue = "" }: { label: string; defaultValue?: string }) {
  const go = useParam("q");
  const [q, setQ] = useState(defaultValue);
  return <TextInput type="search" label={label} isLabelHidden placeholder={label} startIcon="search" hasClear value={q} onChange={(v) => { setQ(v); if (!v) go(null); }} onEnter={() => go(q.trim() || null)} width={260} />;
}
