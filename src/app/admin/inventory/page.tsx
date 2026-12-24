import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { naira } from "@/lib/money";
import { AdminTitle, Panel, StatTile } from "../ui";
import { FilterTabs, SearchBox } from "../nav";
import { StockControls } from "./stock-controls";

export const metadata = { title: "Inventory" };

export default async function Inventory({ searchParams }: PageProps<"/admin/inventory">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = typeof sp.filter === "string" ? sp.filter : sp.low === "1" ? "low" : "all";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const nameFilter = q ? { OR: [{ product: { name: { contains: q, mode: "insensitive" as const } } }, { sku: { contains: q, mode: "insensitive" as const } }] } : {};
  const stockFilter = filter === "out" ? { stock: 0, isActive: true } : filter === "low" ? { stock: { gt: 0, lte: 3 }, isActive: true } : {};

  const [variants, all] = await Promise.all([
    db.variant.findMany({
      where: { product: { status: { not: "ARCHIVED" } }, ...nameFilter, ...stockFilter },
      orderBy: [{ stock: "asc" }, { sku: "asc" }],
      include: { product: { select: { id: true, name: true, price: true } } },
      take: 500,
    }),
    db.variant.findMany({
      where: { product: { status: { not: "ARCHIVED" } }, isActive: true },
      select: { stock: true, price: true, product: { select: { price: true } } },
    }),
  ]);
  const units = all.reduce((n, v) => n + v.stock, 0);
  const value = all.reduce((n, v) => n + v.stock * (v.price ?? v.product.price), 0);
  const out = all.filter((v) => v.stock === 0).length;
  const low = all.filter((v) => v.stock > 0 && v.stock <= 3).length;

  return (
    <>
      <AdminTitle title="Inventory" action={<Button href="/admin/inventory/history" label="Stock history" />} />

      <Grid columns={{ minWidth: 200, max: 4 }} gap={3}>
        <StatTile label="Units in stock" value={units.toLocaleString("en-NG")} />
        <StatTile label="Stock value (selling price)" value={naira(value)} />
        <StatTile label="Low stock (1–3)" value={low} tone={low > 0 ? { variant: "warning", label: "Low" } : undefined} />
        <StatTile label="Out of stock" value={out} tone={out > 0 ? { variant: "error", label: "Restock" } : undefined} />
      </Grid>

      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <FilterTabs
          param="filter"
          label="Stock level"
          value={filter}
          drop={["low"]}
          options={[
            { value: "all", label: `All (${all.length})` },
            { value: "low", label: `Low (${low})` },
            { value: "out", label: `Out (${out})` },
          ]}
        />
        <SearchBox label="Search product or SKU" defaultValue={q} />
      </HStack>

      <Panel description="Use − / + for single units, or More… to add a delivery, write off damaged items, or correct the count after a stock-take. Every change is logged in Stock history.">
        {variants.length === 0 ? (
          <Text color="secondary">Nothing matches.</Text>
        ) : (
          <List hasDividers>
            {variants.map((v) => (
              <ListItem
                key={v.id}
                align="start"
                label={<Link href={`/admin/products/${v.product.id}`}>{v.product.name}</Link>}
                description={
                  <VStack gap={0.5}>
                    <Text type="supporting" color="secondary">
                      {[v.color, v.size].filter(Boolean).join(" / ") || "Standard"} · {v.sku} · {naira(v.price ?? v.product.price)}
                    </Text>
                    {!v.isActive && <HStack gap={1}><Badge label="Hidden" /></HStack>}
                    <StockControls variantId={v.id} sku={v.sku} stock={v.stock} />
                  </VStack>
                }
              />
            ))}
          </List>
        )}
      </Panel>
    </>
  );
}
