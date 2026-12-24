"use client";

import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { submitWholesale, type WholesaleState } from "./actions";

const BUDGETS = ["Under ₦100,000", "₦100,000 – ₦300,000", "₦300,000 – ₦1,000,000", "Over ₦1,000,000"];

export function WholesaleForm() {
  const [state, action, pending] = useActionState<WholesaleState, FormData>(submitWholesale, {});
  const [f, setF] = useState({ name: "", phone: "", email: "", businessName: "", location: "", interests: "", budget: "", message: "" });
  const set = (k: keyof typeof f) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? "" }));

  if (state.ok) {
    return <Banner status="success" title="Thank you!" description="We'll reach out on WhatsApp within one working day with our wholesale catalogue." />;
  }
  return (
    <form action={action}>
      <input type="hidden" name="budget" value={f.budget} />
      <VStack gap={4}>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
          <TextInput label="Your name" isRequired htmlName="name" autoComplete="name" value={f.name} onChange={set("name")} />
          <TextInput label="Phone / WhatsApp" isRequired type="tel" inputMode="tel" htmlName="phone" autoComplete="tel" value={f.phone} onChange={set("phone")} />
          <TextInput label="Email" isOptional type="email" htmlName="email" autoComplete="email" value={f.email} onChange={set("email")} />
          <TextInput label="Business name" isOptional htmlName="businessName" value={f.businessName} onChange={set("businessName")} />
        </Grid>
        <TextInput label="Where are you based?" isRequired htmlName="location" placeholder="City, State" value={f.location} onChange={set("location")} />
        <TextInput label="What would you like to sell?" isRequired htmlName="interests" placeholder="e.g. hoodies, joggers, handbags" value={f.interests} onChange={set("interests")} />
        <Selector label="Budget per order" isOptional placeholder="Choose…" options={BUDGETS} value={f.budget || undefined} onChange={set("budget")} />
        <TextArea label="Anything else?" isOptional htmlName="message" value={f.message} onChange={set("message")} />
        {state.error && <Banner status="error" title={state.error} />}
        <Button type="submit" variant="primary" size="lg" width="100%" label={pending ? "Sending…" : "Send enquiry"} isLoading={pending} />
      </VStack>
    </form>
  );
}
