"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Eyebrow } from "@/components/ui/primitives";

type Props = {
  categories: { slug: string; name: string; count: number }[];
  sizes: string[];
  colors: string[];
};

const SORTS = [
  { v: "featured", l: "Featured" },
  { v: "new", l: "Newest" },
  { v: "best", l: "Best sellers" },
  { v: "price-asc", l: "Price: low to high" },
  { v: "price-desc", l: "Price: high to low" },
];

/** Multi-facet filter panel. Every change updates the URL, so filtered views can be shared and bookmarked. */
export function ShopFilters({ categories, sizes, colors }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");

  const list = (k: string) => params.get(k)?.split(",").filter(Boolean) ?? [];

  function update(mut: (p: URLSearchParams) => void) {
    const p = new URLSearchParams(params.toString());
    mut(p);
    start(() => router.push(`${pathname}?${p.toString()}`, { scroll: false }));
  }

  function toggleList(key: string, value: string) {
    update((p) => {
      const cur = new Set(p.get(key)?.split(",").filter(Boolean) ?? []);
      if (cur.has(value)) cur.delete(value);
      else cur.add(value);
      if (cur.size) p.set(key, [...cur].join(","));
      else p.delete(key);
    });
  }

  function set(key: string, value: string | null) {
    update((p) => (value ? p.set(key, value) : p.delete(key)));
  }

  const activeCount =
    (params.get("category") ? 1 : 0) + list("size").length + list("color").length +
    (params.get("min") || params.get("max") ? 1 : 0) + (params.get("instock") ? 1 : 0) + (params.get("sale") ? 1 : 0);

  const panel = (
    <VStack gap={8} className={`transition-opacity ${pending ? "opacity-60" : ""}`}>
      <VStack gap={2}>
        <Eyebrow>Category</Eyebrow>
        <List density="compact" edge="flush">
          <ListItem label="All products" isSelected={!params.get("category")} onClick={() => set("category", null)} />
          {categories.map((c) => (
            <ListItem
              key={c.slug}
              label={c.name}
              endContent={<Text type="supporting" color="secondary">{c.count}</Text>}
              isSelected={params.get("category") === c.slug}
              onClick={() => set("category", c.slug)}
            />
          ))}
        </List>
      </VStack>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          update((p) => {
            const lo = min.replace(/\D/g, "");
            const hi = max.replace(/\D/g, "");
            if (lo) p.set("min", lo); else p.delete("min");
            if (hi) p.set("max", hi); else p.delete("max");
          });
        }}
      >
        <VStack gap={3}>
          <Eyebrow>Price (₦)</Eyebrow>
          <HStack gap={2}>
            <TextInput label="Minimum price" isLabelHidden inputMode="numeric" placeholder="Min" value={min} onChange={setMin} size="sm" />
            <TextInput label="Maximum price" isLabelHidden inputMode="numeric" placeholder="Max" value={max} onChange={setMax} size="sm" />
          </HStack>
          <HStack>
            <Button type="submit" size="sm" label="Apply price" />
          </HStack>
        </VStack>
      </form>

      {sizes.length > 0 && (
        <VStack gap={3}>
          <Eyebrow>Size</Eyebrow>
          <HStack gap={2} wrap="wrap">
            {sizes.map((s) => (
              <ToggleButton key={s} size="sm" label={`Size ${s}`} isPressed={list("size").includes(s)} onPressedChange={() => toggleList("size", s)}>
                {s}
              </ToggleButton>
            ))}
          </HStack>
        </VStack>
      )}

      {colors.length > 0 && (
        <VStack gap={3}>
          <Eyebrow>Colour</Eyebrow>
          <VStack gap={2}>
            {colors.map((c) => (
              <CheckboxInput key={c} label={c} value={list("color").includes(c)} onChange={() => toggleList("color", c)} />
            ))}
          </VStack>
        </VStack>
      )}

      <VStack gap={3}>
        <Eyebrow>Availability</Eyebrow>
        <Switch label="In stock only" value={params.get("instock") === "1"} onChange={(on) => set("instock", on ? "1" : null)} />
        <Switch label="On sale" value={params.get("sale") === "1"} onChange={(on) => set("sale", on ? "1" : null)} />
      </VStack>

      {activeCount > 0 && (
        <HStack>
          <Button
            variant="ghost"
            label="Clear all filters"
            onClick={() => {
              setMin("");
              setMax("");
              update((p) => ["category", "size", "color", "min", "max", "instock", "sale", "new"].forEach((k) => p.delete(k)));
            }}
          />
        </HStack>
      )}
    </VStack>
  );

  return (
    <>
      <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap" className="mb-6 lg:hidden">
        <Button
          size="sm"
          label={mobileOpen ? "Hide filters" : `Filters${activeCount ? ` (${activeCount})` : ""}`}
          onClick={() => setMobileOpen((o) => !o)}
        />
        <SortSelect value={params.get("sort") ?? "featured"} onChange={(v) => set("sort", v === "featured" ? null : v)} />
      </HStack>
      {mobileOpen && (
        <span className="mb-8 block lg:hidden">
          <Card variant="muted">{panel}</Card>
        </span>
      )}
      <aside className="hidden lg:block">{panel}</aside>
    </>
  );
}

export function SortSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Selector
      label="Sort"
      isLabelHidden
      size="sm"
      variant="secondary"
      options={SORTS.map((s) => ({ value: s.v, label: `Sort: ${s.l}` }))}
      value={value}
      onChange={(v) => v && onChange(v)}
    />
  );
}

export function DesktopSort() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <span className="hidden lg:block">
      <SortSelect
        value={params.get("sort") ?? "featured"}
        onChange={(v) => {
          const p = new URLSearchParams(params.toString());
          if (v === "featured") p.delete("sort"); else p.set("sort", v);
          router.push(`${pathname}?${p.toString()}`, { scroll: false });
        }}
      />
    </span>
  );
}
