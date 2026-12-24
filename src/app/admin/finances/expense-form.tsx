"use client";

import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { addExpense, type FormState } from "../actions";
import { DateField, Field, SelectField, Submit } from "../fields";

export function ExpenseForm({ categories, today }: { categories: string[]; today: string }) {
  // Remount the fields after a successful save so they clear.
  const [round, setRound] = useState(0);
  const [state, action] = useActionState<FormState, FormData>(async (prev, fd) => {
    const res = await addExpense(prev, fd);
    if (res.ok) setRound((r) => r + 1);
    return res;
  }, {});

  return (
    <form action={action}>
      <VStack gap={3} key={round}>
        <Grid columns={{ minWidth: 160, max: 3 }} gap={3}>
          <DateField name="date" label="Date" defaultValue={today} isRequired />
          <SelectField name="category" label="Category" defaultValue={categories[0]} options={categories.map((c) => ({ value: c, label: c }))} />
          <Field name="amount" label="Amount (₦)" inputMode="decimal" placeholder="15000" isRequired />
        </Grid>
        <Field name="note" label="Note" placeholder="e.g. GIG Logistics, December rent" />
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Submit label="Add expense" />
        </HStack>
      </VStack>
      {(state.error || state.ok) && <Banner status={state.error ? "error" : "success"} title={state.error ?? state.ok} />}
    </form>
  );
}
