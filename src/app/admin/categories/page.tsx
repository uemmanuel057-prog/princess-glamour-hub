import { connection } from "next/server";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveCategory } from "../actions";
import { AdminTitle, Panel } from "../ui";
import { Field, Submit } from "../fields";

type C = { name: string; slug: string; description: string | null; image: string | null; sortOrder: number };

function CategoryForm({ id, c, count }: { id: string | null; c?: C; count?: number }) {
  return (
    <form action={saveCategory.bind(null, id)}>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <Field name="name" label="Name" isRequired defaultValue={c?.name} width={170} />
        <Field name="slug" label="Slug" defaultValue={c?.slug} placeholder="Auto" width={150} />
        <Field name="description" label="Short description" defaultValue={c?.description} width={240} />
        <Field name="image" label="Cover image URL" defaultValue={c?.image} width={220} />
        <Field name="sortOrder" label="Order" inputMode="numeric" defaultValue={c?.sortOrder ?? 0} width={80} />
        <Submit label={c ? `Save ${c.name}` : "Add category"} text={c ? "Save" : "Add"} size="sm" />
        {count !== undefined && <Text type="supporting" color="secondary">{count} product{count === 1 ? "" : "s"}</Text>}
      </HStack>
    </form>
  );
}

export default async function Categories() {
  await connection();
  await requireAdmin();
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <>
      <AdminTitle title="Categories" />
      <Panel>
        <VStack gap={3}>
          {cats.map((c, i) => (
            <VStack key={c.id} gap={3}>
              {i > 0 && <Divider />}
              <CategoryForm id={c.id} c={c} count={c._count.products} />
            </VStack>
          ))}
        </VStack>
      </Panel>
      <Panel title="Add a category">
        <CategoryForm id={null} />
      </Panel>
    </>
  );
}
