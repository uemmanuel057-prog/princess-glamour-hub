"use client";

import { useActionState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { saveProduct, saveVariant, type FormState } from "../actions";
import { AreaField, CheckField, Field, SelectField, Submit } from "../fields";

type ProductValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  price: number;
  compareAt: number | null;
  costPrice?: number | null;
  images: string[];
  status: string;
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
};

const naira = (kobo?: number | null) => (kobo ? String(kobo / 100) : "");

export function ProductForm({ product, categories }: { product?: ProductValues; categories: { id: string; name: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(saveProduct.bind(null, product?.id ?? null), {});
  return (
    <form action={action}>
      <VStack gap={4}>
        <Field name="name" label="Name" isRequired defaultValue={product?.name} />
        <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
          <Field name="slug" label="URL slug" defaultValue={product?.slug} placeholder="Auto from name" />
          <SelectField name="categoryId" label="Category" isRequired defaultValue={product?.categoryId} placeholder="Choose…" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          <Field name="price" label="Price (₦)" inputMode="decimal" isRequired defaultValue={naira(product?.price)} />
          <Field name="compareAt" label="“Was” price (₦)" description="Shows a sale badge" inputMode="decimal" defaultValue={naira(product?.compareAt)} />
          <Field name="costPrice" label="Cost price (₦)" description="Private. Used for profit." inputMode="decimal" defaultValue={naira(product?.costPrice)} placeholder="What you paid per item" />
          <SelectField
            name="status"
            label="Status"
            defaultValue={product?.status ?? "ACTIVE"}
            options={[
              { value: "ACTIVE", label: "Active (visible)" },
              { value: "DRAFT", label: "Draft (hidden)" },
              { value: "ARCHIVED", label: "Archived (hidden)" },
            ]}
          />
        </Grid>
        <AreaField name="description" label="Description" isRequired rows={4} defaultValue={product?.description} />
        <AreaField name="images" label="Image URLs" description="One per line; the first is the main photo." rows={3} defaultValue={product?.images.join("\n")} />
        <HStack gap={5} wrap="wrap">
          <CheckField name="isFeatured" label="Featured" defaultChecked={product?.isFeatured} />
          <CheckField name="isNew" label="New arrival" defaultChecked={product?.isNew} />
          <CheckField name="isBestSeller" label="Best seller" defaultChecked={product?.isBestSeller} />
        </HStack>
        <HStack gap={3}><Submit label={product ? "Save product" : "Create product"} /></HStack>
        {state.error && <Banner status="error" title={state.error} />}
        {state.ok && <Banner status="success" title={state.ok} />}
      </VStack>
    </form>
  );
}

type VariantValues = { id: string; sku: string; size: string | null; color: string | null; price: number | null; stock: number; isActive: boolean };

export function VariantRow({ productId, variant }: { productId: string; variant?: VariantValues }) {
  const [state, action] = useActionState<FormState, FormData>(saveVariant.bind(null, productId, variant?.id ?? null), {});
  return (
    <form action={action}>
      <VStack gap={2}>
        <Divider />
        {!variant && <Text weight="semibold">Add a variant</Text>}
        <HStack gap={2} vAlign="end" wrap="wrap">
          <Field name="sku" label="SKU" isRequired defaultValue={variant?.sku} width={170} />
          <Field name="size" label="Size" defaultValue={variant?.size} width={90} />
          <Field name="color" label="Colour" defaultValue={variant?.color} width={130} />
          <Field name="price" label="Price ₦" inputMode="decimal" defaultValue={naira(variant?.price)} placeholder="Product price" width={130} />
          <Field name="stock" label="Stock" inputMode="numeric" isRequired defaultValue={variant?.stock ?? 0} width={90} />
          <CheckField name="isActive" label="Active" defaultChecked={variant?.isActive ?? true} />
          <Submit label={variant ? `Save variant ${variant.sku}` : "Add variant"} text={variant ? "Save" : "Add"} size="sm" />
        </HStack>
        {state.error && <Banner status="error" title={state.error} />}
        {state.ok && <Text type="supporting" color="secondary">{state.ok}</Text>}
      </VStack>
    </form>
  );
}
