import { connection } from "next/server";
import { Text } from "@astryxdesign/core/Text";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Panel } from "../../ui";
import { ProductForm } from "../product-form";

export default async function NewProduct() {
  await connection();
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <AdminTitle title="New product" back={{ href: "/admin/products", label: "Products" }} />
      <Panel>
        <ProductForm categories={categories} />
        <Text type="supporting" color="secondary">After creating, add sizes/colours and stock on the next screen.</Text>
      </Panel>
    </>
  );
}
