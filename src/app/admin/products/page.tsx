import Image from "next/image";
import type { Prisma } from "@/generated/prisma/client";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { naira } from "@/lib/money";
import { AdminTitle, Panel } from "../ui";
import { FilterTabs, SearchBox } from "../nav";

const STATUS_BADGE = { ACTIVE: "success", DRAFT: "neutral", ARCHIVED: "warning" } as const;

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = ["DRAFT", "ACTIVE", "ARCHIVED"].find((s) => s === sp.status) as Prisma.ProductWhereInput["status"];
  const products = await db.product.findMany({
    where: { ...(status ? { status } : {}), ...(q ? { name: { contains: q, mode: "insensitive" } } : {}) },
    orderBy: { updatedAt: "desc" },
    include: { category: true, variants: { select: { stock: true } } },
  });

  return (
    <>
      <AdminTitle title="Products" action={<Button href="/admin/products/new" label="New product" variant="primary" />} />
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <FilterTabs
          param="status"
          label="Product status"
          value={(status as string) ?? "all"}
          options={[
            { value: "all", label: "All" },
            { value: "ACTIVE", label: "Active" },
            { value: "DRAFT", label: "Draft" },
            { value: "ARCHIVED", label: "Archived" },
          ]}
        />
        <SearchBox label="Search products" defaultValue={q} />
      </HStack>
      <Panel>
        <Table density="compact" hasHover>
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>Category</TableHeaderCell>
              <TableHeaderCell>Price</TableHeaderCell>
              <TableHeaderCell>Stock</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Tags</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => {
              const stock = p.variants.reduce((n, v) => n + v.stock, 0);
              const tags = [p.isFeatured && "Featured", p.isNew && "New", p.isBestSeller && "Best seller"].filter(Boolean) as string[];
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <HStack gap={3} vAlign="center">
                      {p.images[0] ? <Image src={p.images[0]} alt="" width={40} height={48} /> : null}
                      <Link href={`/admin/products/${p.id}`}>{p.name}</Link>
                    </HStack>
                  </TableCell>
                  <TableCell>{p.category.name}</TableCell>
                  <TableCell>
                    <Text hasTabularNumbers>{naira(p.price)}</Text>
                    {p.compareAt && <> <Text type="supporting" color="secondary" hasStrikethrough>{naira(p.compareAt)}</Text></>}
                  </TableCell>
                  <TableCell>
                    <HStack gap={1.5} vAlign="center">
                      {stock <= 5 ? <Badge variant={stock === 0 ? "error" : "warning"} label={stock === 0 ? "Out" : `${stock} left`} /> : <Text hasTabularNumbers>{stock}</Text>}
                      <Text type="supporting" color="secondary">{p.variants.length} var.</Text>
                    </HStack>
                  </TableCell>
                  <TableCell><Badge variant={STATUS_BADGE[p.status]} label={p.status[0] + p.status.slice(1).toLowerCase()} /></TableCell>
                  <TableCell><Text type="supporting" color="secondary">{tags.join(", ") || "—"}</Text></TableCell>
                </TableRow>
              );
            })}
            {products.length === 0 && <TableRow><TableCell colSpan={6}><Text color="secondary">No products found.</Text></TableCell></TableRow>}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
