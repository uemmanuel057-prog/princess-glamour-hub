import { notFound } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { archiveProduct } from "../../actions";
import { AdminTitle, Panel } from "../../ui";
import { Submit } from "../../fields";
import { ProductForm, VariantRow } from "../product-form";

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { variants: { orderBy: { sku: "asc" } } } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  return (
    <>
      <AdminTitle
        title={product.name}
        back={{ href: "/admin/products", label: "Products" }}
        action={
          <HStack gap={2} wrap="wrap">
            <Button href={`/product/${product.slug}`} target="_blank" label="View in store" />
            {product.status !== "ARCHIVED" && (
              <form action={archiveProduct.bind(null, product.id)}>
                <Submit label="Archive" variant="destructive" />
              </form>
            )}
          </HStack>
        }
      />
      {sp.created && <Banner status="success" title="Product created" description="Now set up its variants and stock below." />}
      <Panel>
        <ProductForm product={product} categories={categories} />
      </Panel>
      <Panel
        title="Variants & stock"
        description="One row per size/colour combination. Leave price empty to use the product price. Stock is deducted automatically when an order is paid."
      >
        {product.variants.map((v) => <VariantRow key={v.id} productId={product.id} variant={v} />)}
        <VariantRow productId={product.id} />
      </Panel>
    </>
  );
}
