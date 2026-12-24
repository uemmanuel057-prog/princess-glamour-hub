import { connection } from "next/server";
import { Badge } from "@astryxdesign/core/Badge";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { savePromo } from "../actions";
import { AdminTitle, Panel } from "../ui";
import { CheckField, DateField, Field, SelectField, Submit } from "../fields";

const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : "");

type P = { code: string; type: string; value: number; description: string | null; minSubtotal: number; maxUses: number | null; usedCount: number; startsAt: Date | null; endsAt: Date | null; isActive: boolean };

function Fields({ p }: { p?: P }) {
  return (
    <Grid columns={{ minWidth: 180, max: 4 }} gap={3}>
      <Field name="code" label="Code" isRequired defaultValue={p?.code} />
      <SelectField name="type" label="Type" defaultValue={p?.type ?? "PERCENT"} options={[{ value: "PERCENT", label: "% off" }, { value: "FIXED", label: "₦ off" }]} />
      <Field name="value" label="Value (% or ₦)" inputMode="decimal" isRequired defaultValue={p ? (p.type === "FIXED" ? p.value / 100 : p.value) : ""} />
      <Field name="minSubtotal" label="Min. spend (₦)" inputMode="decimal" defaultValue={p ? p.minSubtotal / 100 : 0} />
      <Field name="description" label="Description" description="Shown to customers" defaultValue={p?.description} />
      <Field name="maxUses" label="Max uses" inputMode="numeric" defaultValue={p?.maxUses} placeholder="Unlimited" />
      <DateField name="startsAt" label="Starts" defaultValue={d(p?.startsAt ?? null)} />
      <DateField name="endsAt" label="Ends" defaultValue={d(p?.endsAt ?? null)} />
      <CheckField name="isActive" label="Active" defaultChecked={p?.isActive ?? true} />
    </Grid>
  );
}

export default async function Promos() {
  await connection();
  await requireAdmin();
  const promos = await db.promoCode.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <AdminTitle title="Promo codes" />
      {promos.map((p) => (
        <Panel key={p.id} title={p.code}>
          <form action={savePromo.bind(null, p.id)}>
            <VStack gap={3}>
              <Fields p={p} />
              <HStack gap={3} vAlign="center" wrap="wrap">
                <Submit label={`Save promo ${p.code}`} text="Save" />
                <Text type="supporting" color="secondary">Used {p.usedCount}{p.maxUses ? ` / ${p.maxUses}` : ""} times</Text>
                {!p.isActive && <Badge label="Inactive" />}
              </HStack>
            </VStack>
          </form>
        </Panel>
      ))}
      <Panel title="New promo code">
        <form action={savePromo.bind(null, null)}>
          <VStack gap={3}>
            <Fields />
            <HStack gap={2}><Submit label="Create promo code" text="Create" /></HStack>
          </VStack>
        </form>
      </Panel>
    </>
  );
}
