import { connection } from "next/server";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteBanner, saveBanner } from "../actions";
import { AdminTitle, Panel } from "../ui";
import { CheckField, Field, Submit } from "../fields";

type B = { eyebrow: string | null; title: string; subtitle: string | null; image: string | null; ctaLabel: string | null; ctaHref: string | null; isActive: boolean; sortOrder: number };

function Fields({ b }: { b?: B }) {
  return (
    <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
      <Field name="eyebrow" label="Eyebrow" defaultValue={b?.eyebrow} />
      <Field name="title" label="Headline" description="Use “. ” to split into two lines" isRequired defaultValue={b?.title} />
      <Field name="subtitle" label="Subtitle" defaultValue={b?.subtitle} />
      <Field name="image" label="Image URL" defaultValue={b?.image} />
      <Field name="ctaLabel" label="Button label" defaultValue={b?.ctaLabel} />
      <Field name="ctaHref" label="Button link" defaultValue={b?.ctaHref} placeholder="/shop?sort=new" />
      <Field name="sortOrder" label="Order" inputMode="numeric" defaultValue={b?.sortOrder ?? 0} />
      <CheckField name="isActive" label="Active" defaultChecked={b?.isActive ?? true} />
    </Grid>
  );
}

export default async function Banners() {
  await connection();
  await requireAdmin();
  const banners = await db.banner.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <VStack gap={2}>
        <AdminTitle title="Homepage banners" />
        <Text color="secondary">The first active banner (lowest order) sets the line under the homepage headline and its main button. The runway models are set in Lookbook.</Text>
      </VStack>
      {banners.map((b) => (
        <Panel key={b.id} title={b.title}>
          <form action={saveBanner.bind(null, b.id)}>
            <VStack gap={3}>
              <Fields b={b} />
              <HStack gap={2}><Submit label={`Save banner ${b.title}`} text="Save" /></HStack>
            </VStack>
          </form>
          <form action={deleteBanner.bind(null, b.id)}>
            <Submit label={`Delete banner ${b.title}`} text="Delete banner" variant="ghost" size="sm" />
          </form>
        </Panel>
      ))}
      <Panel title="New banner">
        <form action={saveBanner.bind(null, null)}>
          <VStack gap={3}>
            <Fields />
            <HStack gap={2}><Submit label="Add banner" /></HStack>
          </VStack>
        </form>
      </Panel>
    </>
  );
}
